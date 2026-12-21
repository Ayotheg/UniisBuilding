import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createPublicSupabaseClient } from "@/backend/supabase/server";
import { BUILDERS } from "@/data/builders";
import { CAMPUSES } from "@/data/campuses";

/**
 * GET /api/builders/search?q=handle
 * Searches registered builders across ALL universities so product submitters
 * can tag verified co-builders by @handle.
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const raw = (searchParams.get("q") || "").trim().replace(/^@/, "").toLowerCase();

  if (!raw || raw.length < 2) {
    return NextResponse.json({ builders: [] });
  }

  if (!isSupabaseConfigured()) {
    const campusMap = Object.fromEntries(CAMPUSES.map((c) => [c.slug, c]));
    const matches = BUILDERS.filter(
      (b) =>
        b.handle.toLowerCase().includes(raw) ||
        b.name.toLowerCase().includes(raw)
    )
      .slice(0, 6)
      .map((b) => ({
        handle: b.handle,
        name: b.name,
        initials: b.initials,
        avatarBg: b.avatarBg,
        avatarUrl: b.avatarUrl || null,
        campusSlug: b.campusSlug,
        campusShort: campusMap[b.campusSlug]?.short || "",
      }));
    return NextResponse.json({ builders: matches });
  }

  try {
    const supabase = createPublicSupabaseClient();
    const escaped = raw.replace(/[%_,]/g, "");

    let { data: rows, error } = await supabase
      .from("public_builders")
      .select("id, handle, name, initials, avatar_bg, avatar_url, campus_id")
      .or(`handle.ilike.%${escaped}%,name.ilike.%${escaped}%`)
      .limit(6);

    if (
      error &&
      (error.code === "42501" ||
        /avatar_url|permission denied/i.test(String(error.message || "")))
    ) {
      const retry = await supabase
        .from("public_builders")
        .select("id, handle, name, initials, avatar_bg, campus_id")
        .or(`handle.ilike.%${escaped}%,name.ilike.%${escaped}%`)
        .limit(6);
      rows = retry.data;
      error = retry.error;
    }

    if (error) throw error;

    const campusIds = Array.from(
      new Set((rows || []).map((r) => r.campus_id).filter(Boolean))
    );
    let campusById = new Map();
    if (campusIds.length > 0) {
      const { data: campuses } = await supabase
        .from("campuses")
        .select("id, slug, short")
        .in("id", campusIds);
      campusById = new Map((campuses || []).map((c) => [c.id, c]));
    }

    const builders = (rows || []).map((r) => {
      const campus = campusById.get(r.campus_id);
      return {
        handle: r.handle,
        name: r.name,
        initials: r.initials || r.name.slice(0, 2).toUpperCase(),
        avatarBg: r.avatar_bg || "#181A1F",
        avatarUrl: r.avatar_url || null,
        campusSlug: campus?.slug || "",
        campusShort: campus?.short || "",
      };
    });

    return NextResponse.json({ builders });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Could not search builders", builders: [] },
      { status: 500 }
    );
  }
}
