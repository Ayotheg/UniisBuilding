import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  getBuilderProfilePayload,
  updateBuilderProfile,
} from "@/backend/services/auth.service";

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

    if (affectsPublicDirectory) {
      revalidateTag("directory", "max");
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

export async function DELETE() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock", deleted: true });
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

    const { url } = getSupabaseConfig();
    const secretKey =
      process.env.SUPABASE_SECRET_KEY?.trim() ||
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      "";

    const adminClient =
      url && secretKey
        ? createClient(url, secretKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          })
        : null;

    // 1. Delete the user's `public.builders` row (cascades products, upvotes, collaborators, stories)
    const writer = adminClient || supabase;
    const { error: delBuilderErr } = await writer
      .from("builders")
      .delete()
      .eq("user_id", user.id);

    if (delBuilderErr) throw delBuilderErr;

    // 2. Delete the `auth.users` account if server secret key is configured
    if (adminClient) {
      await adminClient.auth.admin.deleteUser(user.id).catch(() => {});
    }

    // 3. Sign out session & clear cached directory pages
    await supabase.auth.signOut().catch(() => {});
    revalidateTag("directory", "max");
    revalidateTag("builders", "max");
    revalidateTag("products", "max");
    revalidateTag("leaderboard", "max");
    revalidateTag("stories", "max");

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete account" },
      { status: 500 }
    );
  }
}
