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
    const newCampus =
      payload?.newCampus && typeof payload.newCampus === "object"
        ? payload.newCampus
        : null;
    const url = normalizeHttpUrl(payload?.url);

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: "Community name must be between 2 and 80 characters." },
        { status: 400 }
      );
    }
    if (!campusSlug && !newCampus?.name) {
      return NextResponse.json(
        { error: "Please select a university or enter your university name." },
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

    let campus = null;
    if (newCampus?.name) {
      const reqName = String(newCampus.name).trim().slice(0, 120);
      const reqShortRaw = String(newCampus.short || "").trim().toUpperCase();
      const reqShort = (
        reqShortRaw ||
        reqName
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .toUpperCase()
      ).slice(0, 12);
      const reqSlug = (reqShort || reqName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40);
      const reqCity = String(newCampus.city || "").trim().slice(0, 60) || "Nigeria";
      const reqState = String(newCampus.state || "").trim().slice(0, 60) || "Campus";

      if (reqName.length < 3 || !reqSlug) {
        return NextResponse.json(
          { error: "Enter a valid university name and acronym." },
          { status: 400 }
        );
      }

      const { data: existingCampus } = await supabase
        .from("campuses")
        .select("id, slug, short")
        .eq("slug", reqSlug)
        .maybeSingle();

      if (existingCampus) {
        campus = existingCampus;
      } else {
        const { data: createdCampus, error: createErr } = await supabase
          .from("campuses")
          .insert({
            slug: reqSlug,
            short: reqShort,
            name: reqName,
            city: reqCity,
            state: reqState,
            tagline: "Student-built campus innovation",
            color: "#0B0C0E",
            is_approved: false,
          })
          .select("id, slug, short")
          .single();

        if (createErr) throw createErr;
        campus = createdCampus;
      }
    } else {
      const { data: foundCampus, error: campusErr } = await supabase
        .from("campuses")
        .select("id, slug, short")
        .eq("slug", campusSlug)
        .maybeSingle();

      if (campusErr) throw campusErr;
      campus = foundCampus;
    }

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
