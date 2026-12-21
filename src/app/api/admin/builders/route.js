import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { requireRole } from "@/backend/services/admin.service";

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

    let { data: builders, error } = await supabase
      .from("builders")
      .select(
        "id, name, handle, initials, avatar_bg, avatar_url, is_featured, public_profile, role, campuses:campus_id ( short, slug )"
      )
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (
      error &&
      (error.code === "42501" ||
        /avatar_url|permission denied/i.test(String(error.message || "")))
    ) {
      const retry = await supabase
        .from("builders")
        .select(
          "id, name, handle, initials, avatar_bg, is_featured, public_profile, role, campuses:campus_id ( short, slug )"
        )
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });
      builders = retry.data;
      error = retry.error;
    }

    if (error) throw error;

    const [{ data: products }, collabRes] = await Promise.all([
      supabase
        .from("products")
        .select("id, submitted_by, upvote_count")
        .eq("status", "approved"),
      supabase
        .from("product_collaborators")
        .select("product_id, builder_id"),
    ]);

    const productMap = new Map((products || []).map((p) => [p.id, p]));
    const statsByBuilder = new Map();
    const seenPairs = new Set();

    const addStat = (builderId, productId, upvotes) => {
      const pairKey = `${builderId}:${productId}`;
      if (seenPairs.has(pairKey)) return;
      seenPairs.add(pairKey);
      const cur = statsByBuilder.get(builderId) || {
        productCount: 0,
        upvotes: 0,
      };
      cur.productCount += 1;
      cur.upvotes += upvotes || 0;
      statsByBuilder.set(builderId, cur);
    };

    for (const p of products || []) {
      addStat(p.submitted_by, p.id, p.upvote_count);
    }

    if (!collabRes.error) {
      for (const c of collabRes.data || []) {
        const p = productMap.get(c.product_id);
        if (p) addStat(c.builder_id, p.id, p.upvote_count);
      }
    }

    const enriched = (builders || []).map((b) => {
      const st = statsByBuilder.get(b.id) || { productCount: 0, upvotes: 0 };
      return {
        id: b.id,
        name: b.name,
        handle: b.handle,
        initials: b.initials,
        avatarBg: b.avatar_bg || "#181A1F",
        avatarUrl: b.avatar_url || null,
        isFeatured: Boolean(b.is_featured),
        publicProfile: Boolean(b.public_profile),
        role: b.role,
        campusShort: b.campuses?.short || "",
        productCount: st.productCount,
        upvotes: st.upvotes,
      };
    });

    return NextResponse.json({ ok: true, builders: enriched });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to load builders" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const payload = await request.json();
    const id = payload?.id;
    const isFeatured = Boolean(payload?.isFeatured);

    if (!id) {
      return NextResponse.json(
        { error: "Builder id is required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("builders")
      .update({ is_featured: isFeatured })
      .eq("id", id)
      .select("id, handle, is_featured")
      .maybeSingle();

    if (error) throw error;

    revalidateTag("directory", { expire: 0 });
    revalidateTag("builders", { expire: 0 });
    return NextResponse.json({ ok: true, builder: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to update featured builder" },
      { status: 500 }
    );
  }
}
