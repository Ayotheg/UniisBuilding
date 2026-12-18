import { provisionBuilderForUser } from "./auth.service";
import { toOptimizedLogoUrl } from "../media/imagekit";

export const VALID_CATEGORIES = new Set([
  "finance",
  "education",
  "navigation",
  "commerce",
  "utilities",
  "social",
  "others",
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

  const newCampus =
    payload?.newCampus && typeof payload.newCampus === "object"
      ? payload.newCampus
      : null;

  if (!name || name.length < 2 || name.length > 80) {
    return { error: "Product name must be between 2 and 80 characters.", status: 400 };
  }
  if (!tagline || tagline.length < 6 || tagline.length > 160) {
    return { error: "Tagline must be between 6 and 160 characters.", status: 400 };
  }
  if (!campusSlug && !newCampus?.name) {
    return { error: "Please select a campus or enter your university name.", status: 400 };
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

  let campus = null;

  if (newCampus?.name) {
    const reqName = String(newCampus.name).trim().slice(0, 120);
    const reqShortRaw = String(newCampus.short || "").trim().toUpperCase();
    const reqShort = (
      reqShortRaw ||
      reqName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    ).slice(0, 12);
    const reqSlug = slugify(reqShort || reqName);
    const reqCity = String(newCampus.city || "").trim().slice(0, 60) || "Nigeria";
    const reqState = String(newCampus.state || "").trim().slice(0, 60) || "Campus";

    if (reqName.length < 3 || !reqSlug) {
      return {
        error: "Please enter a valid university name and short acronym (e.g. Babcock University, BU).",
        status: 400,
      };
    }

    // Check if campus already exists (approved or already pending)
    const { data: existingCampus } = await supabase
      .from("campuses")
      .select("id, slug, short")
      .eq("slug", reqSlug)
      .maybeSingle();

    if (existingCampus) {
      campus = existingCampus;
    } else {
      const { data: createdCampus, error: createCampusErr } = await supabase
        .from("campuses")
        .insert({
          slug: reqSlug,
          short: reqShort,
          name: reqName,
          city: reqCity,
          state: reqState,
          tagline: "Student-built campus innovation",
          color: "#0B0C0E",
          is_approved: false,
        })
        .select("id, slug, short")
        .single();

      if (createCampusErr) {
        return {
          error:
            createCampusErr.message ||
            "Could not register new university. Ask an admin to add it in /admin.",
          status: 400,
        };
      }
      campus = createdCampus;
    }
  } else {
    const { data: foundCampus, error: campusErr } = await supabase
      .from("campuses")
      .select("id, slug, short")
      .eq("slug", campusSlug)
      .eq("is_approved", true)
      .maybeSingle();

    if (campusErr) throw campusErr;
    campus = foundCampus;
  }

  if (!campus) {
    return { error: "Selected campus was not found.", status: 404 };
  }

  const builder = await provisionBuilderForUser(supabase, user);

  // Validate any tagged co-builders (must be registered users with a handle; any campus allowed)
  const rawHandles = Array.isArray(payload?.collaboratorHandles)
    ? payload.collaboratorHandles
    : [];
  const normalizedHandles = Array.from(
    new Set(
      rawHandles
        .map((h) => String(h || "").trim().replace(/^@/, "").toLowerCase())
        .filter((h) => h && h !== builder.handle.toLowerCase())
    )
  ).slice(0, 4);

  let verifiedCollaborators = [];
  if (normalizedHandles.length > 0) {
    const { data: foundBuilders, error: collabLookupErr } = await supabase
      .from("builders")
      .select("id, handle, name")
      .in("handle", normalizedHandles);

    if (collabLookupErr) throw collabLookupErr;

    const foundSet = new Set(
      (foundBuilders || []).map((b) => b.handle.toLowerCase())
    );
    const missing = normalizedHandles.filter((h) => !foundSet.has(h));
    if (missing.length > 0) {
      return {
        error: `Collaborator ${missing.map((m) => `@${m}`).join(", ")} is not registered yet. Ask them to sign in and set their username first.`,
        status: 400,
      };
    }
    verifiedCollaborators = foundBuilders || [];
  }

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
      // Persist co-builder tags if migration 0008 is applied
      if (verifiedCollaborators.length > 0) {
        try {
          await supabase.from("product_collaborators").upsert(
            verifiedCollaborators.map((c) => ({
              product_id: inserted.id,
              builder_id: c.id,
              role_label: "Co-builder",
            })),
            { onConflict: "product_id,builder_id", ignoreDuplicates: true }
          );
        } catch {
          // Graceful if migration 0008 hasn't been executed yet
        }
      }

      return {
        status: 201,
        product: {
          ...inserted,
          campusSlug: campus.slug,
          campusShort: campus.short,
          collaborators: verifiedCollaborators.map((c) => ({
            handle: c.handle,
            name: c.name,
          })),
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
