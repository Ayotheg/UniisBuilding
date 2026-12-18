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
