import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { requireRole } from "@/backend/services/admin.service";

export async function PATCH(request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["editor", "admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const payload = await request.json();
    const status = payload?.status;
    if (!["new", "contacted", "archived"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("story_nominations")
      .update({ status })
      .eq("id", id)
      .select("id, status")
      .maybeSingle();

    if (error) throw error;
    return NextResponse.json({ ok: true, nomination: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to update nomination" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["editor", "admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const { error } = await supabase
      .from("story_nominations")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete nomination" },
      { status: 500 }
    );
  }
}
