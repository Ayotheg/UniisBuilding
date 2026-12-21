import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  getBuilderProfilePayload,
  updateBuilderProfile,
} from "@/backend/services/auth.service";
import {
  addContactToResendAudience,
  removeContactFromResendAudience,
} from "@/backend/services/resend.service";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      authenticated: false,
      mode: "mock",
      profile: null,
    });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({
        authenticated: false,
        mode: "supabase",
        profile: null,
      });
    }

    const profile = await getBuilderProfilePayload(supabase, user);
    return NextResponse.json({
      authenticated: true,
      mode: "supabase",
      profile,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Authentication required", requiresAuth: true },
        { status: 401 }
      );
    }

    const patch = await request.json();
    if (!patch || typeof patch !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 }
      );
    }

    const { profile, affectsPublicDirectory } = await updateBuilderProfile(
      supabase,
      user,
      patch
    );

    // Sync explicit mailing list opt-in / opt-out with Resend Audience
    if (
      patch?.notifications &&
      typeof patch.notifications.weeklyDigest === "boolean" &&
      user.email
    ) {
      if (patch.notifications.weeklyDigest) {
        await addContactToResendAudience({
          email: user.email,
          name: profile?.name || user.user_metadata?.full_name || "",
        });
      } else {
        await removeContactFromResendAudience(user.email);
      }
    }

    if (affectsPublicDirectory) {
      revalidateTag("directory", { expire: 0 });
      revalidateTag("builders", { expire: 0 });
      revalidateTag("products", { expire: 0 });
      revalidateTag("stories", { expire: 0 });
    }

    return NextResponse.json({
      authenticated: true,
      mode: "supabase",
      profile,
    });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json(
        { error: "That builder handle is already taken." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: err?.message || "Failed to update profile" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock", deleted: true });
  }

  try {
    // Defense-in-depth CSRF check on Origin header
    const originHeader = request.headers.get("origin");
    const reqOrigin = new URL(request.url).origin;
    const forwardedHost = request.headers.get("x-forwarded-host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const allowedOrigins = new Set([reqOrigin]);
    if (forwardedHost) {
      allowedOrigins.add(`${forwardedProto}://${forwardedHost}`);
    }
    if (originHeader && !allowedOrigins.has(originHeader)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    if (body?.confirm !== "DELETE") {
      return NextResponse.json(
        { error: 'Confirmation required: send { "confirm": "DELETE" }.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Authentication required", requiresAuth: true },
        { status: 401 }
      );
    }

    const { url } = getSupabaseConfig();
    const secretKey =
      process.env.SUPABASE_SECRET_KEY?.trim() ||
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      "";

    // Fail closed if server secret key isn't configured so auth.users never survives silently
    if (!url || !secretKey) {
      return NextResponse.json(
        {
          error:
            "Account deletion is temporarily unavailable. Contact support to remove your account.",
        },
        { status: 503 }
      );
    }

    const adminClient = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Block admin self-deletion so /admin cannot be accidentally locked out
    const { data: builderRow, error: builderFetchErr } = await adminClient
      .from("builders")
      .select("id, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (builderFetchErr) throw builderFetchErr;

    if (builderRow?.role === "admin") {
      return NextResponse.json(
        {
          error:
            "Admin accounts cannot be self-deleted. Demote your role in Supabase first.",
        },
        { status: 403 }
      );
    }

    // 1. Remove all user-owned Storage files (`product-logos/${user.id}/*`) before deleting auth user
    try {
      let offset = 0;
      const pageSize = 100;
      while (true) {
        const { data: files, error: listErr } = await adminClient.storage
          .from("product-logos")
          .list(user.id, { limit: pageSize, offset });
        if (listErr || !files || files.length === 0) break;
        const paths = files
          .filter((f) => f?.name)
          .map((f) => `${user.id}/${f.name}`);
        if (paths.length > 0) {
          await adminClient.storage.from("product-logos").remove(paths);
        }
        if (files.length < pageSize) break;
        offset += pageSize;
      }
    } catch (storageErr) {
      console.error(
        "[UniBuilds] Storage cleanup warning during account delete:",
        storageErr?.message || storageErr
      );
    }

    // 2. Delete the user's `public.builders` row (cascades products, upvotes, collaborators, stories)
    const { error: delBuilderErr } = await adminClient
      .from("builders")
      .delete()
      .eq("user_id", user.id);

    if (delBuilderErr) throw delBuilderErr;

    // 3. Delete the `auth.users` account and explicitly verify there was no error
    const { error: delAuthErr } = await adminClient.auth.admin.deleteUser(
      user.id
    );
    if (delAuthErr) {
      throw new Error(
        delAuthErr.message || "Could not remove authentication account."
      );
    }

    // 4. Remove from Resend mailing list (if subscribed) & clear local auth cookies
    if (user.email) {
      await removeContactFromResendAudience(user.email);
    }
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});

    revalidateTag("directory", { expire: 0 });
    revalidateTag("builders", { expire: 0 });
    revalidateTag("products", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });
    revalidateTag("stories", { expire: 0 });

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete account" },
      { status: 500 }
    );
  }
}
