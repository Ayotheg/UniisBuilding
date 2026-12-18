import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createPublicSupabaseClient } from "@/backend/supabase/server";

export async function POST(_request, { params }) {
  const { slug } = await params;
  if (!slug) {
    return NextResponse.json({ error: "Missing story slug" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase.rpc("increment_story_views", {
      p_slug: slug,
    });

    if (error) {
      // Gracefully succeed if migration 0005 hasn't been applied yet
      return NextResponse.json({ ok: false, skipped: true });
    }

    return NextResponse.json({
      ok: true,
      mode: "supabase",
      views: typeof data === "number" ? data : null,
    });
  } catch {
    return NextResponse.json({ ok: false, skipped: true });
  }
}
