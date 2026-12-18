"use client";

/**
 * Thin Client Bridge: Product Submissions & Logo Uploads
 * Frontend UI components import these helpers without touching `@supabase/*`.
 */

export async function uploadProductLogo(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/uploads/logo", {
    method: "POST",
    credentials: "same-origin",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Logo upload failed");
  }
  return data;
}

export async function submitProduct(payload) {
  const res = await fetch("/api/products", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Product submission failed");
  }
  return data;
}

export async function searchRegisteredBuilders(query) {
  const cleaned = String(query || "").trim().replace(/^@/, "");
  if (cleaned.length < 2) return [];
  try {
    const res = await fetch(
      `/api/builders/search?q=${encodeURIComponent(cleaned)}`,
      { method: "GET", credentials: "same-origin" }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.builders) ? data.builders : [];
  } catch {
    return [];
  }
}

export async function submitCommunity(payload) {
  const res = await fetch("/api/communities", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.status === 503) {
    return {
      ok: true,
      mode: "mock",
      community: {
        id: `mock-comm-${Date.now()}`,
        name: payload.name,
        url: payload.url,
        status: "pending",
        campusSlug: payload.campusSlug,
        campusShort: (payload.campusSlug || "").toUpperCase(),
      },
    };
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Community submission failed");
  }
  return data;
}
