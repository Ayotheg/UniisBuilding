import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  listAdminCampuses,
  requireRole,
  upsertAdminCampus,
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
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const campuses = await listAdminCampuses(supabase);
    return NextResponse.json({ ok: true, campuses });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch campuses" },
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
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const payload = await request.json();
    const result = await upsertAdminCampus(supabase, payload);
    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    revalidateTag("directory", "max");
    return NextResponse.json({ ok: true, campus: result.campus });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to save campus" },
      { status: 500 }
    );
  }
}
