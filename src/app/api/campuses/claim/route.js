import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";

function slugify(value = "") {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * POST /api/campuses/claim
 * Lets any authenticated student claim an unlisted university from the
 * `/campuses/claim` directory, inserting it into `public.campuses` as
 * `is_approved = false` for the `/admin` Universities queue.
 */
export async function POST(request) {
  if (!isSupabaseConfigured()) {
    const body = await request.json().catch(() => ({}));
    return NextResponse.json(
      {
        ok: true,
        mode: "mock",
        campus: {
          name: body?.name || "University",
          short: (body?.short || "UNI").toUpperCase(),
          slug: slugify(body?.short || body?.name || "uni"),
          is_approved: false,
        },
      },
      { status: 201 }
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
          error: "Sign in with Google to put your university on the map.",
          requiresAuth: true,
        },
        { status: 401 }
      );
    }

    const payload = await request.json();
    const name = typeof payload?.name === "string" ? payload.name.trim().slice(0, 120) : "";
    const shortRaw = typeof payload?.short === "string" ? payload.short.trim().toUpperCase() : "";
    const short = (
      shortRaw ||
      name
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    ).slice(0, 12);
    const slug = slugify(short || name);
    const city =
      typeof payload?.city === "string" && payload.city.trim()
        ? payload.city.trim().slice(0, 60)
        : "Nigeria";
    const state =
      typeof payload?.state === "string" && payload.state.trim()
        ? payload.state.trim().slice(0, 60)
        : "Campus";

    if (name.length < 3 || !slug) {
      return NextResponse.json(
        { error: "Enter a valid university name and acronym." },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("campuses")
      .select("id, slug, short, name, is_approved")
      .eq("slug", slug)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({
        ok: true,
        alreadyExists: true,
        campus: existing,
      });
    }

    const { data: created, error: createErr } = await supabase
      .from("campuses")
      .insert({
        slug,
        short,
        name,
        city,
        state,
        tagline: "Student-built campus innovation",
        color: "#0B0C0E",
        is_approved: false,
      })
      .select("id, slug, short, name, is_approved")
      .single();

    if (createErr) throw createErr;

    return NextResponse.json({ ok: true, campus: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Could not claim campus" },
      { status: 500 }
    );
  }
}
