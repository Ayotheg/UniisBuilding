"use client";

import { STORIES } from "@/data/stories";

/**
 * Thin Client Bridge for Chief Editor & Admin Story Studio (`/admin/stories`).
 *
 * Aligns 1:1 with the Backend Engineer's endpoints:
 * - `GET /api/admin/stories`
 * - `POST /api/admin/stories`
 * - `POST /api/uploads/logo` (reused for inline story image uploads -> ImageKit/Supabase CDN)
 *
 * Includes a seamless local preview fallback when `/api/admin/stories` returns `503`
 * (e.g. local frontend dev without `.env.local` Supabase credentials).
 */

const LOCAL_DRAFTS_KEY = "unibuilds.local_editor_stories.v1";

function readLocalStoriesFallback() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_DRAFTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return STORIES.map((s) => ({
    id: s.slug,
    slug: s.slug,
    quote: s.quote,
    title: s.title || "",
    content_md: s.contentMd || "",
    read_time: s.readTime || "4 min read",
    portrait_bg: s.portraitBg || "#1F2937",
    status: "published",
    published_at: s.publishedAt || new Date().toISOString(),
    builders: { handle: s.builderHandle, name: s.authorFullName || s.author },
    campuses: { slug: s.campusSlug, short: s.campusShort },
    products: s.productSlug ? { slug: s.productSlug } : null,
  }));
}

function writeLocalStoryFallback(payload) {
  if (typeof window === "undefined") return null;
  const list = readLocalStoriesFallback();
  const entry = {
    id: payload.slug,
    slug: payload.slug,
    quote: payload.quote,
    title: payload.title || null,
    content_md: payload.contentMd || null,
    read_time: payload.readTime || "4 min read",
    portrait_bg: payload.portraitBg || "#1F2937",
    status: payload.status === "published" ? "published" : "draft",
    published_at:
      payload.status === "published" ? new Date().toISOString() : null,
    builders: { handle: payload.builderHandle, name: payload.builderHandle },
    campuses: {
      slug: payload.campusSlug,
      short: payload.campusSlug?.toUpperCase(),
    },
    products: payload.productSlug ? { slug: payload.productSlug } : null,
  };

  const idx = list.findIndex((item) => item.slug === entry.slug);
  if (idx >= 0) list[idx] = entry;
  else list.unshift(entry);

  try {
    window.localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore
  }
  return entry;
}

export async function fetchEditorStories() {
  const res = await fetch("/api/admin/stories", {
    method: "GET",
    credentials: "same-origin",
  });

  if (res.status === 503) {
    return {
      mode: "mock",
      stories: readLocalStoriesFallback(),
    };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Unable to load stories");
    err.status = res.status;
    throw err;
  }

  return {
    mode: "supabase",
    stories: data.stories || [],
  };
}

export async function saveEditorStory(payload) {
  const res = await fetch("/api/admin/stories", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.status === 503) {
    const story = writeLocalStoryFallback(payload);
    return { mode: "mock", story };
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Failed to save story");
    err.status = res.status;
    throw err;
  }

  return { mode: "supabase", story: data.story };
}

export async function uploadStoryImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/uploads/logo", {
    method: "POST",
    credentials: "same-origin",
    body: formData,
  });

  if (res.status === 503) {
    // Local preview fallback via object URL when Supabase Storage isn't configured locally
    return { url: URL.createObjectURL(file), mode: "mock" };
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Image upload failed");
  }

  return {
    url: data.cdnUrl || data.publicUrl,
    mode: "supabase",
  };
}

export async function deleteEditorStory(slug) {
  const res = await fetch(`/api/admin/stories/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    credentials: "same-origin",
  });

  if (res.status === 503) {
    const remaining = readLocalStoriesFallback().filter((s) => s.slug !== slug);
    try {
      window.localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(remaining));
    } catch {
      // Ignore
    }
    return { mode: "mock", deleted: true };
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Failed to delete story");
  }
  return { mode: "supabase", deleted: true };
}

export async function fetchStoryNominations() {
  const res = await fetch("/api/nominations", {
    method: "GET",
    credentials: "same-origin",
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data?.nominations) ? data.nominations : [];
}

export async function updateStoryNomination(id, status) {
  const res = await fetch(`/api/admin/nominations/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "Failed to update nomination");
  return data;
}

export async function deleteStoryNomination(id) {
  const res = await fetch(`/api/admin/nominations/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "Failed to delete nomination");
  return data;
}
