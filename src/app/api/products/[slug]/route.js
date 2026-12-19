import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { provisionBuilderForUser } from "@/backend/services/auth.service";

function extractOwnedLogoStoragePath(logoUrl, userId) {
  if (!logoUrl || !userId || typeof logoUrl !== "string") return null;
  const marker = "/storage/v1/object/public/product-logos/";
  const idx = logoUrl.indexOf(marker);
  if (idx === -1) return null;
  try {
    const path = decodeURIComponent(
      logoUrl.slice(idx + marker.length).split("?")[0]
    );
    return path.startsWith(`${userId}/`) ? path : null;
  } catch {
    return null;
  }
}

/**
 * DELETE /api/products/[slug]
 * Allows the builder who submitted a product (or an admin) to permanently delete it.
 * Cascades upvotes & product_collaborators via Postgres FKs and cleans up the product logo in Storage.
 */
export async function DELETE(request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock", deleted: true });
  }

  try {
    // Defense-in-depth CSRF Origin check
    const originHeader = request.headers.get("origin");
    const reqOrigin = new URL(request.url).origin;
    const forwardedHost = request.headers.get("x-forwarded-host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const allowedOrigins = new Set([reqOrigin]);
    if (forwardedHost) {
      allowedOrigins.add(`${forwardedProto}://${forwardedHost}`);
    }
    if (originHeader && !allowedOrigins.has(originHeader)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    if (body?.confirm !== "DELETE") {
      return NextResponse.json(
        { error: 'Confirmation required: send { "confirm": "DELETE" }.' },
        { status: 400 }
      );
    }

    const { slug } = await params;
    if (!slug) {
      return NextResponse.json(
        { error: "Product slug is required." },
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
        { error: "Sign in with Google to delete your product.", requiresAuth: true },
        { status: 401 }
      );
    }

    const builder = await provisionBuilderForUser(supabase, user);

    const { data: product, error: findErr } = await supabase
      .from("products")
      .select("id, slug, name, submitted_by, logo_url, campuses ( slug )")
      .eq("slug", slug)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const isOwner = product.submitted_by === builder.id;
    const isAdmin = builder.role === "admin";
    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "Only the builder who submitted this product can delete it." },
        { status: 403 }
      );
    }

    // Delete the product row (enforced by RLS `Builders can delete own products` / `Admins can delete products`)
    const { data: deletedRows, error: delErr } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id)
      .select("id");

    if (delErr) throw delErr;
    if (!deletedRows || deletedRows.length === 0) {
      return NextResponse.json(
        {
          error:
            "Could not delete product. Ensure migration 0012_builder_delete_own_product.sql has been run.",
        },
        { status: 403 }
      );
    }

    // Best-effort cleanup of the product logo in Supabase Storage (only if owned by caller)
    const ownedPath = extractOwnedLogoStoragePath(product.logo_url, user.id);
    if (ownedPath) {
      await supabase.storage
        .from("product-logos")
        .remove([ownedPath])
        .catch(() => {});
    }

    revalidateTag("directory", { expire: 0 });
    revalidateTag("products", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });
    revalidateTag("builders", { expire: 0 });
    revalidateTag("stories", { expire: 0 });

    return NextResponse.json({
      ok: true,
      deleted: true,
      campusSlug: product.campuses?.slug || null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete product" },
      { status: 500 }
    );
  }
}
