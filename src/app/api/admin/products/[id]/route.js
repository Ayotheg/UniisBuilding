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

    revalidateTag("directory", { expire: 0 });
    revalidateTag("products", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });
    revalidateTag("builders", { expire: 0 });
    revalidateTag("stories", { expire: 0 });

    return NextResponse.json({ ok: true, product: result.product });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to moderate product" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock", deleted: true });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const { id } = await params;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;

    revalidateTag("directory", { expire: 0 });
    revalidateTag("products", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });
    revalidateTag("builders", { expire: 0 });
    revalidateTag("stories", { expire: 0 });

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete product" },
      { status: 500 }
    );
  }
}
