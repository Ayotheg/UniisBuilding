import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { requireRole } from "@/backend/services/admin.service";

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
    const statusFilter = searchParams.get("status") || "pending";

    let query = supabase
      .from("communities")
      .select(
        `
        id,
        name,
        url,
        status,
        created_at,
        campuses ( id, slug, short, name ),
        builders:submitted_by ( id, name, handle )
      `
      )
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ ok: true, communities: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to load communities" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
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

    const body = await request.json();
    const id = body?.id;
    const nextStatus = body?.status;

    if (!id || !["approved", "rejected", "pending"].includes(nextStatus)) {
      return NextResponse.json(
        { error: "Valid community id and status (approved/rejected/pending) required." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("communities")
      .update({ status: nextStatus })
      .eq("id", id)
      .select("id, name, url, status, campuses ( slug, short )")
      .maybeSingle();

    if (error) throw error;
    if (!updated) {
      return NextResponse.json(
        { error: "Community not found" },
        { status: 404 }
      );
    }

    revalidateTag("directory", "max");
    return NextResponse.json({ ok: true, community: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to moderate community" },
      { status: 500 }
    );
  }
}
