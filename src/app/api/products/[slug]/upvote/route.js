import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { provisionBuilderForUser } from "@/backend/services/auth.service";

/**
 * POST /api/products/[slug]/upvote
 * Toggles the authenticated builder's upvote on an approved product.
 * The Postgres trigger `trg_sync_product_upvote_count` atomically updates
 * `public.products.upvote_count`.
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

    const builder = await provisionBuilderForUser(supabase, user);

    const { data: product, error: prodErr } = await supabase
      .from("products")
      .select("id, slug, upvote_count")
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

    // Check if the builder already upvoted this product
    const { data: existing, error: existErr } = await supabase
      .from("upvotes")
      .select("id")
      .eq("product_id", product.id)
      .eq("builder_id", builder.id)
      .maybeSingle();

    if (existErr) throw existErr;

    let upvoted = false;
    if (existing) {
      const { error: delErr } = await supabase
        .from("upvotes")
        .delete()
        .eq("id", existing.id);
      if (delErr) throw delErr;
      upvoted = false;
    } else {
      const { error: insErr } = await supabase.from("upvotes").insert({
        product_id: product.id,
        builder_id: builder.id,
      });
      if (insErr) throw insErr;
      upvoted = true;
    }

    // Read updated atomic counter
    const { data: refreshed, error: refErr } = await supabase
      .from("products")
      .select("upvote_count")
      .eq("id", product.id)
      .single();

    if (refErr) throw refErr;

    revalidateTag("directory", "max");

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
