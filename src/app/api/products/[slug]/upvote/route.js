import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { provisionBuilderForUser } from "@/backend/services/auth.service";

// Lightweight per-user in-memory sliding window (20 toggles / 60s per instance)
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;
const recentByUser = new Map();

function isRateLimited(userId) {
  const now = Date.now();
  const list = (recentByUser.get(userId) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (list.length >= RATE_LIMIT_MAX) {
    recentByUser.set(userId, list);
    return true;
  }
  list.push(now);
  recentByUser.set(userId, list);
  return false;
}

/**
 * POST /api/products/[slug]/upvote
 * Atomically toggles the authenticated builder's upvote on an approved product.
 * Blocks self-upvotes & co-builder upvotes, rate-limits spam toggling, and
 * revalidates only ranking-affected cache tags (not stories).
 */
export async function POST(_request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured", mode: "mock" },
      { status: 503 }
    );
  }

  try {
    const { slug } = await params;
    if (!slug) {
      return NextResponse.json(
        { error: "Product slug is required" },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Sign in with Google to upvote products", requiresAuth: true },
        { status: 401 }
      );
    }

    if (isRateLimited(user.id)) {
      return NextResponse.json(
        { error: "Too many upvote requests. Please slow down." },
        { status: 429 }
      );
    }

    const builder = await provisionBuilderForUser(supabase, user);

    // Preferred path: atomic Postgres RPC (`0010_ranking_hardening.sql`)
    const { data: rpcRows, error: rpcErr } = await supabase.rpc(
      "toggle_product_upvote",
      { p_slug: slug }
    );

    if (!rpcErr && Array.isArray(rpcRows) && rpcRows[0]) {
      revalidateTag("products", { expire: 0 });
      revalidateTag("leaderboard", { expire: 0 });
      revalidateTag("builders", { expire: 0 });

      return NextResponse.json({
        ok: true,
        slug,
        upvoted: Boolean(rpcRows[0].upvoted),
        upvotes: rpcRows[0].upvote_count,
      });
    }

    if (rpcErr) {
      const rpcMsg = String(rpcErr.message || "");
      if (rpcMsg.includes("SELF_UPVOTE_FORBIDDEN")) {
        return NextResponse.json(
          { error: "You can't upvote a product you built." },
          { status: 400 }
        );
      }
      if (rpcMsg.includes("Product not found")) {
        return NextResponse.json(
          { error: "Product not found" },
          { status: 404 }
        );
      }
      // Only fall back when migration 0010 RPC isn't installed yet
      if (!rpcMsg.includes("toggle_product_upvote")) {
        throw rpcErr;
      }
    }

    // Fallback path if migration 0010 hasn't been executed yet
    const { data: product, error: prodErr } = await supabase
      .from("products")
      .select("id, slug, submitted_by, upvote_count")
      .eq("slug", slug)
      .eq("status", "approved")
      .maybeSingle();

    if (prodErr) throw prodErr;
    if (!product) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    if (product.submitted_by === builder.id) {
      return NextResponse.json(
        { error: "You can't upvote a product you built." },
        { status: 400 }
      );
    }

    // Also block co-builders from upvoting
    try {
      const { data: collabRow } = await supabase
        .from("product_collaborators")
        .select("product_id")
        .eq("product_id", product.id)
        .eq("builder_id", builder.id)
        .maybeSingle();
      if (collabRow) {
        return NextResponse.json(
          { error: "You can't upvote a product you built." },
          { status: 400 }
        );
      }
    } catch {
      // Ignore if 0008 isn't applied yet
    }

    const { data: deletedRows, error: delErr } = await supabase
      .from("upvotes")
      .delete()
      .eq("product_id", product.id)
      .eq("builder_id", builder.id)
      .select("id");

    if (delErr) throw delErr;

    let upvoted = false;
    if (!deletedRows || deletedRows.length === 0) {
      const { error: insErr } = await supabase
        .from("upvotes")
        .upsert(
          { product_id: product.id, builder_id: builder.id },
          { onConflict: "product_id,builder_id", ignoreDuplicates: true }
        );
      if (insErr) throw insErr;
      upvoted = true;
    }

    const { data: refreshed, error: refErr } = await supabase
      .from("products")
      .select("upvote_count")
      .eq("id", product.id)
      .single();

    if (refErr) throw refErr;

    revalidateTag("products", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });
    revalidateTag("builders", { expire: 0 });

    return NextResponse.json({
      ok: true,
      slug: product.slug,
      upvoted,
      upvotes: refreshed.upvote_count,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to toggle upvote" },
      { status: 500 }
    );
  }
}
