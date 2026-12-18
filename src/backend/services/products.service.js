import { provisionBuilderForUser } from "./auth.service";
import { toOptimizedLogoUrl } from "../media/imagekit";

export const VALID_CATEGORIES = new Set([
  "finance",
  "education",
  "navigation",
  "commerce",
  "utilities",
  "social",
]);

export const ALLOWED_LOGO_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/avif",
]);

export const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

function slugify(value) {
  return (value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function normalizeHttpUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function submitProduct(supabase, user, payload) {
  const name = typeof payload?.name === "string" ? payload.name.trim() : "";
  const tagline =
    typeof payload?.tagline === "string" ? payload.tagline.trim() : "";
  const campusSlug =
    typeof payload?.campusSlug === "string"
      ? payload.campusSlug.trim().toLowerCase()
      : "";
  const category =
    typeof payload?.category === "string"
      ? payload.category.trim().toLowerCase()
      : "";
  const liveUrl = normalizeHttpUrl(payload?.liveUrl || payload?.url);

  if (!name || name.length < 2 || name.length > 80) {
    return { error: "Product name must be between 2 and 80 characters.", status: 400 };
  }
  if (!tagline || tagline.length < 6 || tagline.length > 160) {
    return { error: "Tagline must be between 6 and 160 characters.", status: 400 };
  }
  if (!campusSlug) {
    return { error: "Please select a campus.", status: 400 };
  }
  if (!VALID_CATEGORIES.has(category)) {
    return {
      error: `Category must be one of: ${Array.from(VALID_CATEGORIES).join(", ")}.`,
      status: 400,
    };
  }
  if (!liveUrl) {
    return { error: "Please provide a valid http(s) live URL.", status: 400 };
  }

  const { data: campus, error: campusErr } = await supabase
    .from("campuses")
    .select("id, slug, short")
    .eq("slug", campusSlug)
    .eq("is_approved", true)
    .maybeSingle();

  if (campusErr) throw campusErr;
  if (!campus) {
    return { error: "Selected campus was not found.", status: 404 };
  }

  const builder = await provisionBuilderForUser(supabase, user);

  const baseSlug = slugify(name) || "product";
  const description =
    typeof payload?.description === "string"
      ? payload.description.trim().slice(0, 1200) || null
      : null;
  const altTo =
    typeof payload?.altTo === "string"
      ? payload.altTo.trim().slice(0, 80) || null
      : null;
  const logoUrl = payload?.logoUrl ? normalizeHttpUrl(payload.logoUrl) : null;
  const darkLogoWell = Boolean(payload?.darkLogoWell);

  let candidateSlug = baseSlug;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const { data: inserted, error: insertErr } = await supabase
      .from("products")
      .insert({
        campus_id: campus.id,
        submitted_by: builder.id,
        slug: candidateSlug,
        name,
        tagline,
        description,
        alt_to: altTo,
        category,
        live_url: liveUrl,
        logo_url: logoUrl,
        dark_logo_well: darkLogoWell,
        status: "pending",
      })
      .select(
        "id, slug, name, tagline, category, live_url, logo_url, dark_logo_well, status, created_at"
      )
      .single();

    if (!insertErr) {
      return {
        status: 201,
        product: {
          ...inserted,
          campusSlug: campus.slug,
          campusShort: campus.short,
        },
      };
    }

    if (insertErr.code === "23505") {
      const suffix = Math.floor(100 + Math.random() * 900);
      candidateSlug = `${baseSlug.slice(0, 54)}-${suffix}`;
      continue;
    }

    throw insertErr;
  }

  return { error: "Could not allocate a unique product slug.", status: 409 };
}

export async function uploadProductLogo(supabase, user, file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    return { error: "A logo image file is required.", status: 400 };
  }

  if (!ALLOWED_LOGO_TYPES.has(file.type)) {
    return {
      error: "Unsupported file type. Use PNG, JPEG, WebP, AVIF, or SVG.",
      status: 400,
    };
  }

  if (file.size > MAX_LOGO_BYTES) {
    return { error: "Logo must be 2 MB or smaller.", status: 400 };
  }

  const extMap = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/svg+xml": "svg",
    "image/avif": "avif",
  };
  const ext = extMap[file.type] || "png";
  const safeBase = slugify((file.name || "logo").replace(/\.[^.]+$/, "")) || "logo";
  const objectPath = `${user.id}/${Date.now()}-${safeBase}.${ext}`;

  const bytes = new Uint8Array(await file.arrayBuffer());
  const { error: uploadErr } = await supabase.storage
    .from("product-logos")
    .upload(objectPath, bytes, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadErr) throw uploadErr;

  const { data: urlData } = supabase.storage
    .from("product-logos")
    .getPublicUrl(objectPath);

  return {
    status: 201,
    path: objectPath,
    publicUrl: urlData.publicUrl,
    cdnUrl: toOptimizedLogoUrl(urlData.publicUrl),
  };
}
