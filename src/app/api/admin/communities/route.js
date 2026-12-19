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

    const buildQuery = (withFooterCol) => {
      let q = supabase
        .from("communities")
        .select(
          `
          id,
          name,
          url,
          status,
          ${withFooterCol ? "is_footer_featured," : ""}
          created_at,
          campuses ( id, slug, short, name ),
          builders:submitted_by ( id, name, handle )
        `
        )
        .order("created_at", { ascending: false });

      if (statusFilter && statusFilter !== "all") {
        q = q.eq("status", statusFilter);
      }
      return q;
    };

    let { data, error } = await buildQuery(true);
    if (
      error &&
      String(error.message || "").includes("is_footer_featured")
    ) {
      const retry = await buildQuery(false);
      data = retry.data;
      error = retry.error;
    }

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
    const hasFooterToggle = typeof body?.isFooterFeatured === "boolean";

    if (!id) {
      return NextResponse.json(
        { error: "Valid community id is required." },
        { status: 400 }
      );
    }

    const updates = {};
    if (nextStatus !== undefined) {
      if (!["approved", "rejected", "pending"].includes(nextStatus)) {
        return NextResponse.json(
          { error: "Status must be approved, rejected, or pending." },
          { status: 400 }
        );
      }
      updates.status = nextStatus;
      if (nextStatus !== "approved") {
        updates.is_footer_featured = false;
      }
    }

    if (hasFooterToggle) {
      updates.is_footer_featured = body.isFooterFeatured;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Provide status or isFooterFeatured to update." },
        { status: 400 }
      );
    }

    let { data: updated, error } = await supabase
      .from("communities")
      .update(updates)
      .eq("id", id)
      .select(
        "id, name, url, status, is_footer_featured, campuses ( slug, short )"
      )
      .maybeSingle();

    if (
      error &&
      String(error.message || "").includes("is_footer_featured")
    ) {
      if (hasFooterToggle && nextStatus === undefined) {
        return NextResponse.json(
          {
            error:
              "Run migration 0011_footer_partner_communities.sql in Supabase first.",
          },
          { status: 400 }
        );
      }
      const safeUpdates = { ...updates };
      delete safeUpdates.is_footer_featured;
      const retry = await supabase
        .from("communities")
        .update(safeUpdates)
        .eq("id", id)
        .select("id, name, url, status, campuses ( slug, short )")
        .maybeSingle();
      updated = retry.data;
      error = retry.error;
    }

    if (error) throw error;
    if (!updated) {
      return NextResponse.json(
        { error: "Community not found" },
        { status: 404 }
      );
    }

    revalidateTag("directory", { expire: 0 });
    return NextResponse.json({ ok: true, community: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to moderate community" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock", deleted: true });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const body = await request.json().catch(() => ({}));
    const id = body?.id;
    if (!id) {
      return NextResponse.json(
        { error: "Community id is required." },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("communities").delete().eq("id", id);
    if (error) throw error;

    revalidateTag("directory", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete community" },
      { status: 500 }
    );
  }
}
