import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  createOrUpdateStory,
  listAllStories,
  requireRole,
} from "@/backend/services/admin.service";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["editor", "admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const stories = await listAllStories(supabase);
    return NextResponse.json({ ok: true, stories });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch stories" },
      { status: 500 }
    );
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
    const gate = await requireRole(supabase, ["editor", "admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const payload = await request.json();
    const result = await createOrUpdateStory(supabase, gate.builder, payload);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    revalidateTag("directory", { expire: 0 });
    revalidateTag("stories", { expire: 0 });

    return NextResponse.json({ ok: true, story: result.story });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to save story" },
      { status: 500 }
    );
  }
}
