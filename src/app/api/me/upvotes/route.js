import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { provisionBuilderForUser } from "@/backend/services/auth.service";

export async function GET(request) {
  await cookies();

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      items: [],
      total: 0,
      hasMore: false,
    });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const builder = await provisionBuilderForUser(supabase, user);

    const { searchParams } = new URL(request.url);
    const rawLimit = Number.parseInt(searchParams.get("limit") || "10", 10);
    const rawOffset = Number.parseInt(searchParams.get("offset") || "0", 10);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 20)
      : 10;
    const offset = Number.isFinite(rawOffset) ? Math.max(rawOffset, 0) : 0;

    const { data, error, count } = await supabase
      .from("upvotes")
      .select(
        `
        id,
        created_at,
        products!inner (
          id,
          slug,
          name,
          tagline,
          category,
          icon_name,
          logo_bg,
          logo_color,
          logo_url,
          upvote_count,
          status,
          campuses (
            slug,
            short,
            color
          )
        )
      `,
        { count: "exact" }
      )
      .eq("builder_id", builder.id)
      .eq("products.status", "approved")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const items = (data || [])
      .filter((row) => row.products)
      .map((row) => ({
        slug: row.products.slug,
        name: row.products.name,
        tagline: row.products.tagline,
        category: row.products.category,
        iconName: row.products.icon_name || "Sparkle",
        logoBg: row.products.logo_bg || "#111214",
        logoColor: row.products.logo_color || "#FFFFFF",
        logoUrl: row.products.logo_url || null,
        upvotes: row.products.upvote_count ?? 0,
        campusShort: row.products.campuses?.short || null,
        campusSlug: row.products.campuses?.slug || null,
        campusColor: row.products.campuses?.color || "#0B0C0E",
        upvotedAt: row.created_at,
      }));

    const total = typeof count === "number" ? count : offset + items.length;
    const hasMore = offset + items.length < total;

    return NextResponse.json({
      items,
      total,
      hasMore,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to load upvoted products" },
      { status: 500 }
    );
  }
}
