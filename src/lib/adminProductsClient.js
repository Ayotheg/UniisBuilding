"use client";

import { PRODUCTS } from "@/data/products";
import { CAMPUSES } from "@/data/campuses";

/**
 * Thin Client Bridge for Admin Product & Campus Moderation (`/admin`).
 * Aligns 1:1 with:
 * - `GET /api/admin/products?status=pending|approved|rejected|all`
 * - `PATCH /api/admin/products/[id]` `{ status: "approved" | "rejected" | "pending" }`
 * - `GET /api/admin/campuses` & `POST /api/admin/campuses`
 */

const LOCAL_MOD_KEY = "unibuilds.local_admin_products.v1";
const LOCAL_CAMPUSES_KEY = "unibuilds.local_admin_campuses.v1";
const LOCAL_COMMUNITIES_KEY = "unibuilds.local_admin_communities.v1";

function readLocalMockCommunities() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_COMMUNITIES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return CAMPUSES.flatMap((c) =>
    (c.communities || []).map((comm, idx) => ({
      id: `mock-comm-${c.slug}-${idx}`,
      name: comm.name,
      url: comm.url,
      status: idx === 0 && c.slug === "futa" ? "pending" : "approved",
      campuses: { slug: c.slug, short: c.short, name: c.name },
      builders: { name: "Community Lead", handle: "lead" },
    }))
  );
}

function readLocalMockCampuses() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CAMPUSES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return CAMPUSES.map((c) => ({
    id: `mock-campus-${c.slug}`,
    slug: c.slug,
    short: c.short,
    name: c.name,
    city: c.city,
    state: c.state,
    tagline: c.tagline,
    color: c.color,
    is_approved: true,
  }));
}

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

export async function deleteAdminProduct(id) {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
  });

  if (res.status === 503) {
    const remaining = readLocalMockQueue().filter((item) => item.id !== id);
    try {
      window.localStorage.setItem(LOCAL_MOD_KEY, JSON.stringify(remaining));
    } catch {
      // Ignore
    }
    return { mode: "mock", deleted: true };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || "Failed to delete product");
  }

  return { mode: "supabase", deleted: true };
}

export async function fetchAdminCampuses() {
  const res = await fetch("/api/admin/campuses", {
    method: "GET",
    credentials: "same-origin",
  });

  if (res.status === 503) {
    return { mode: "mock", campuses: readLocalMockCampuses() };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Unable to fetch campuses");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", campuses: data.campuses || [] };
}

export async function saveAdminCampus(payload) {
  const res = await fetch("/api/admin/campuses", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.status === 503) {
    const list = readLocalMockCampuses();
    let updatedList;
    if (payload.id) {
      updatedList = list.map((c) =>
        c.id === payload.id ? { ...c, is_approved: payload.isApproved } : c
      );
    } else {
      const slug = (payload.short || payload.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      const entry = {
        id: `mock-campus-${slug}`,
        slug,
        short: payload.short.toUpperCase(),
        name: payload.name,
        city: payload.city || "Nigeria",
        state: payload.state || "Campus",
        tagline: payload.tagline || "Student-built campus innovation",
        color: payload.color || "#0B0C0E",
        is_approved: true,
      };
      updatedList = [entry, ...list.filter((c) => c.slug !== slug)];
    }
    try {
      window.localStorage.setItem(
        LOCAL_CAMPUSES_KEY,
        JSON.stringify(updatedList)
      );
    } catch {
      // Ignore
    }
    return { mode: "mock", campuses: updatedList };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Failed to save campus");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", campus: data.campus };
}

export async function deleteAdminCampus(id) {
  const res = await fetch("/api/admin/campuses", {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });

  if (res.status === 503) {
    const remaining = readLocalMockCampuses().filter((c) => c.id !== id);
    try {
      window.localStorage.setItem(LOCAL_CAMPUSES_KEY, JSON.stringify(remaining));
    } catch {
      // Ignore
    }
    return { mode: "mock", deleted: true };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || "Failed to delete university");
  }
  return { mode: "supabase", deleted: true };
}

export async function fetchAdminCommunities(status = "pending") {
  const res = await fetch(
    `/api/admin/communities?status=${encodeURIComponent(status)}`,
    {
      method: "GET",
      credentials: "same-origin",
    }
  );

  if (res.status === 503) {
    const all = readLocalMockCommunities();
    const filtered =
      status === "all" ? all : all.filter((item) => item.status === status);
    return { mode: "mock", communities: filtered };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Unable to fetch communities");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", communities: data.communities || [] };
}

export async function moderateAdminCommunity(id, nextStatus) {
  const res = await fetch("/api/admin/communities", {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, status: nextStatus }),
  });

  if (res.status === 503) {
    const list = readLocalMockCommunities();
    const updated = list.map((item) =>
      item.id === id ? { ...item, status: nextStatus } : item
    );
    try {
      window.localStorage.setItem(
        LOCAL_COMMUNITIES_KEY,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore
    }
    return {
      mode: "mock",
      community: updated.find((item) => item.id === id) || null,
    };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Failed to update community");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", community: data.community };
}

export async function deleteAdminCommunity(id) {
  const res = await fetch("/api/admin/communities", {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });

  if (res.status === 503) {
    const remaining = readLocalMockCommunities().filter((c) => c.id !== id);
    try {
      window.localStorage.setItem(
        LOCAL_COMMUNITIES_KEY,
        JSON.stringify(remaining)
      );
    } catch {
      // Ignore
    }
    return { mode: "mock", deleted: true };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || "Failed to delete community");
  }
  return { mode: "supabase", deleted: true };
}

export async function toggleCommunityFooterFeatured(id, isFooterFeatured) {
  const res = await fetch("/api/admin/communities", {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, isFooterFeatured }),
  });

  if (res.status === 503) {
    return {
      mode: "mock",
      community: { id, is_footer_featured: isFooterFeatured },
    };
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Failed to update footer feature");
  }

  return { mode: "supabase", community: data.community };
}

export async function fetchAdminBuilders() {
  const res = await fetch("/api/admin/builders", {
    method: "GET",
    credentials: "same-origin",
  });

  if (res.status === 503) {
    return { mode: "mock", builders: [] };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Unable to fetch builders");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", builders: data.builders || [] };
}

export async function toggleBuilderFeatured(id, isFeatured) {
  const res = await fetch("/api/admin/builders", {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, isFeatured }),
  });

  if (res.status === 503) {
    return { mode: "mock", builder: { id, is_featured: isFeatured } };
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Failed to update builder");
  }

  return { mode: "supabase", builder: data.builder };
}
