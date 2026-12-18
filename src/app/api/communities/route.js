import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { provisionBuilderForUser } from "@/backend/services/auth.service";

function normalizeHttpUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  let candidate = raw.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function POST(request) {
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
        {
          error: "Sign in with Google to submit a community",
          requiresAuth: true,
        },
        { status: 401 }
      );
    }

    const payload = await request.json();
    const name = typeof payload?.name === "string" ? payload.name.trim() : "";
    const campusSlug =
      typeof payload?.campusSlug === "string"
        ? payload.campusSlug.trim().toLowerCase()
        : "";
    const url = normalizeHttpUrl(payload?.url);

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: "Community name must be between 2 and 80 characters." },
        { status: 400 }
      );
    }
    if (!campusSlug) {
      return NextResponse.json(
        { error: "Please select a university." },
        { status: 400 }
      );
    }
    if (!url) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid link (X/Twitter, WhatsApp, Telegram, GDG, or website).",
        },
        { status: 400 }
      );
    }

    const { data: campus, error: campusErr } = await supabase
      .from("campuses")
      .select("id, slug, short")
      .eq("slug", campusSlug)
      .maybeSingle();

    if (campusErr) throw campusErr;
    if (!campus) {
      return NextResponse.json(
        { error: "Selected university was not found." },
        { status: 404 }
      );
    }

    const builder = await provisionBuilderForUser(supabase, user);

    const { data: inserted, error: insertErr } = await supabase
      .from("communities")
      .insert({
        campus_id: campus.id,
        name,
        url,
        status: "pending",
        submitted_by: builder.id,
      })
      .select("id, name, url, status, created_at")
      .single();

    if (insertErr) {
      if (insertErr.code === "23505") {
        return NextResponse.json(
          {
            error: `"${name}" is already listed or pending review for ${campus.short}.`,
          },
          { status: 409 }
        );
      }
      throw insertErr;
    }

    return NextResponse.json(
      {
        ok: true,
        community: {
          ...inserted,
          campusSlug: campus.slug,
          campusShort: campus.short,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to submit community" },
      { status: 500 }
    );
  }
}
