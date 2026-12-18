import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createPublicSupabaseClient } from "@/backend/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      mode: "mock",
      configured: false,
      message:
        "Supabase env vars are not set. App is serving mock fallback data from src/data/*.",
    });
  }

  try {
    const supabase = createPublicSupabaseClient();
    const [campuses, products, builders, stories] = await Promise.all([
      supabase.from("campus_leaderboard").select("id", { count: "exact", head: true }),
      supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("status", "approved"),
      supabase
        .from("public_builders")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("stories")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
    ]);

    const firstError =
      campuses.error || products.error || builders.error || stories.error;
    if (firstError) {
      return NextResponse.json(
        {
          ok: false,
          mode: "supabase",
          configured: true,
          error: firstError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: "supabase",
      configured: true,
      counts: {
        campuses: campuses.count ?? 0,
        products: products.count ?? 0,
        builders: builders.count ?? 0,
        stories: stories.count ?? 0,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        configured: true,
        error: err?.message || "Unknown Supabase connection error",
      },
      { status: 500 }
    );
  }
}
