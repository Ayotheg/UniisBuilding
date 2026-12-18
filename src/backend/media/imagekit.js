/**
 * ImageKit.io CDN Proxy Helper (over Supabase Storage `product-logos` bucket)
 *
 * When `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` is configured (e.g. `https://ik.imagekit.io/unibuilds`),
 * rewrites Supabase Storage public URLs into ImageKit CDN URLs with automatic
 * AVIF/WebP conversion (`f-auto`), resizing, and edge caching — saving Supabase egress.
 *
 * Falls back cleanly to the raw URL when ImageKit is not configured.
 */

const SUPABASE_BUCKET_SEGMENT = "/storage/v1/object/public/product-logos/";

export function getImageKitEndpoint() {
  const raw = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim() || "";
  return raw.replace(/\/+$/, "");
}

export function toOptimizedLogoUrl(
  rawUrl,
  { width = 128, height = 128, quality = 80 } = {}
) {
  if (!rawUrl || typeof rawUrl !== "string") return null;

  const endpoint = getImageKitEndpoint();
  if (!endpoint) return rawUrl;

  // Already an ImageKit URL
  if (rawUrl.startsWith(endpoint)) return rawUrl;

  const markerIndex = rawUrl.indexOf(SUPABASE_BUCKET_SEGMENT);
  if (markerIndex === -1) {
    // Local `/logos/...` asset or external URL — leave untouched
    return rawUrl;
  }

  const objectPath = rawUrl
    .slice(markerIndex + SUPABASE_BUCKET_SEGMENT.length)
    .replace(/^\/+/, "");

  if (!objectPath) return rawUrl;

  const cdnBase = `${endpoint}/${objectPath}`;
  const isSvg = /\.svg(\?|$)/i.test(objectPath);
  if (isSvg) {
    return cdnBase;
  }

  const transforms = `w-${width},h-${height},c-at_max,f-auto,q-${quality}`;
  const separator = cdnBase.includes("?") ? "&" : "?";
  return `${cdnBase}${separator}tr=${transforms}`;
}
