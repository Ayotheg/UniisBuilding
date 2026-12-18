import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  moderateProduct,
  requireRole,
} from "@/backend/services/admin.service";

export async function PATCH(request, { params }) {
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

    const { id } = await params;
    const body = await request.json();
    const result = await moderateProduct(supabase, id, body?.status);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    revalidateTag("directory", "max");

    return NextResponse.json({ ok: true, product: result.product });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to moderate product" },
      { status: 500 }
    );
  }
}
