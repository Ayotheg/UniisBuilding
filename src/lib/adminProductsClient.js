"use client";

import { PRODUCTS } from "@/data/products";

/**
 * Thin Client Bridge for Admin Product Moderation (`/admin`).
 * Aligns 1:1 with:
 * - `GET /api/admin/products?status=pending|approved|rejected|all`
 * - `PATCH /api/admin/products/[id]` `{ status: "approved" | "rejected" | "pending" }`
 */

const LOCAL_MOD_KEY = "unibuilds.local_admin_products.v1";

function readLocalMockQueue() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_MOD_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return PRODUCTS.slice(0, 6).map((p, idx) => ({
    id: `mock-${p.slug}`,
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    description: null,
    alt_to: p.altTo || null,
    category: p.category,
    live_url: p.url,
    logo_url: p.logo,
    dark_logo_well: p.darkLogoWell,
    upvote_count: p.upvotes,
    status: idx < 2 ? "pending" : "approved",
    created_at: new Date().toISOString(),
    campuses: {
      slug: p.campusSlug,
      short: p.campusSlug.toUpperCase(),
      name: p.campusSlug.toUpperCase(),
    },
    builders: {
      name: p.builderName,
      handle: p.builderHandle,
    },
  }));
}

export async function fetchAdminProducts(status = "pending") {
  const res = await fetch(
    `/api/admin/products?status=${encodeURIComponent(status)}`,
    {
      method: "GET",
      credentials: "same-origin",
    }
  );

  if (res.status === 503) {
    const all = readLocalMockQueue();
    const filtered =
      status === "all" ? all : all.filter((item) => item.status === status);
    return { mode: "mock", products: filtered };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Unable to fetch moderation queue");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", products: data.products || [] };
}

export async function moderateAdminProduct(id, nextStatus) {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nextStatus }),
  });

  if (res.status === 503) {
    const list = readLocalMockQueue();
    const updated = list.map((item) =>
      item.id === id ? { ...item, status: nextStatus } : item
    );
    try {
      window.localStorage.setItem(LOCAL_MOD_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
    return {
      mode: "mock",
      product: updated.find((item) => item.id === id) || null,
    };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Failed to update product status");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", product: data.product };
}
