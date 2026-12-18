import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  listModerationProducts,
  requireRole,
} from "@/backend/services/admin.service";

export async function GET(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "pending";
    const products = await listModerationProducts(supabase, status);

    return NextResponse.json({ ok: true, products });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch moderation queue" },
      { status: 500 }
    );
  }
}
