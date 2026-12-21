import { sendWelcomeEmail } from "@/backend/services/resend.service";

const AVATAR_PRESETS = [
  "futa-hoodie",
  "emerald-crew",
  "slate-tee",
  "amber-cap",
  "violet-knit",
  "rose-jacket",
];

const AVATAR_BGS = [
  "#181A1F",
  "#065F46",
  "#1E293B",
  "#7C2D12",
  "#312E81",
  "#881337",
];

const BASE_BUILDER_SELECT = `
  id,
  user_id,
  name,
  handle,
  avatar_id,
  initials,
  avatar_bg,
  role,
  campus_id,
  custom_campus_request,
  quote,
  public_profile,
  notify_upvotes,
  notify_approvals,
  notify_weekly_digest
`;

const FULL_BUILDER_SELECT = `${BASE_BUILDER_SELECT}, avatar_url, x_handle, github_handle, linkedin_url, website_url`;
const AVATAR_ONLY_BUILDER_SELECT = `${BASE_BUILDER_SELECT}, avatar_url`;

function deterministicIndex(str, mod) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash % mod;
}

function buildInitials(name) {
  const parts = (name || "UB").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "UB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function slugifyHandle(raw) {
  const cleaned = (raw || "builder")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
  return cleaned || "builder";
}

export function extractGoogleAvatarUrl(user) {
  if (!user) return null;
  const meta = user.user_metadata || {};
  const fromMeta = meta.avatar_url || meta.picture || null;
  if (typeof fromMeta === "string" && fromMeta.trim()) {
    return fromMeta.trim();
  }
  const identityData = user.identities?.[0]?.identity_data || {};
  const fromIdentity = identityData.avatar_url || identityData.picture || null;
  if (typeof fromIdentity === "string" && fromIdentity.trim()) {
    return fromIdentity.trim();
  }
  return null;
}

function isMissingExtendedColumnError(err) {
  const msg = String(err?.message || "").toLowerCase();
  return (
    err?.code === "42501" ||
    msg.includes("permission denied") ||
    msg.includes("avatar_url") ||
    msg.includes("x_handle") ||
    msg.includes("github_handle") ||
    msg.includes("linkedin_url") ||
    msg.includes("website_url")
  );
}

function mapBuilderToProfile(builder, user, campusSlug, stats) {
  const googleAvatarUrl = extractGoogleAvatarUrl(user);
  return {
    id: builder.id,
    userId: builder.user_id,
    name: builder.name,
    handle: builder.handle,
    email: user?.email || "",
    avatarUrl: builder.avatar_url || googleAvatarUrl || null,
    initials: builder.initials || buildInitials(builder.name),
    avatarBg: builder.avatar_bg || "#181A1F",
    role: builder.role || "student",
    campusSlug: campusSlug || null,
    customCampusRequest: builder.custom_campus_request || null,
    quote: builder.quote || "",
    xHandle: builder.x_handle || "",
    githubHandle: builder.github_handle || "",
    linkedinUrl: builder.linkedin_url || "",
    websiteUrl: builder.website_url || "",
    publicProfile: Boolean(builder.public_profile),
    notifications: {
      upvotes: Boolean(builder.notify_upvotes),
      approvals: Boolean(builder.notify_approvals),
      weeklyDigest: Boolean(builder.notify_weekly_digest),
    },
    submittedCount: stats?.submittedCount ?? 0,
    upvotedCount: stats?.upvotedCount ?? 0,
    upvotedProductSlugs: stats?.upvotedProductSlugs ?? [],
  };
}

/**
 * Finds or lazily creates the `public.builders` row for an authenticated
 * Supabase Auth user (`auth.uid()`), syncing their original Google OAuth
 * profile picture (`avatar_url`) so it shows across TopBar, Profile, Builders,
 * and Top Stories.
 */
export async function provisionBuilderForUser(supabase, user) {
  const googleAvatarUrl = extractGoogleAvatarUrl(user);
  let supportsAvatarUrlCol = true;

  let { data: existing, error: fetchErr } = await supabase
    .from("builders")
    .select(FULL_BUILDER_SELECT)
    .eq("user_id", user.id)
    .maybeSingle();

  // Safe fallbacks if migrations 0007 or 0008 haven't been executed yet
  let activeSelect = FULL_BUILDER_SELECT;
  if (fetchErr && isMissingExtendedColumnError(fetchErr)) {
    activeSelect = AVATAR_ONLY_BUILDER_SELECT;
    const retry1 = await supabase
      .from("builders")
      .select(activeSelect)
      .eq("user_id", user.id)
      .maybeSingle();
    existing = retry1.data;
    fetchErr = retry1.error;

    if (fetchErr && isMissingExtendedColumnError(fetchErr)) {
      supportsAvatarUrlCol = false;
      activeSelect = BASE_BUILDER_SELECT;
      const retry2 = await supabase
        .from("builders")
        .select(activeSelect)
        .eq("user_id", user.id)
        .maybeSingle();
      existing = retry2.data;
      fetchErr = retry2.error;
    }
  }

  if (fetchErr) throw fetchErr;

  if (existing) {
    // Only backfill Google profile photo when builder hasn't set a custom photo yet
    if (supportsAvatarUrlCol && googleAvatarUrl && !existing.avatar_url) {
      const { data: synced } = await supabase
        .from("builders")
        .update({ avatar_url: googleAvatarUrl })
        .eq("id", existing.id)
        .select(activeSelect)
        .maybeSingle();
      if (synced) return synced;
      return { ...existing, avatar_url: googleAvatarUrl };
    }
    return {
      ...existing,
      avatar_url: existing.avatar_url || googleAvatarUrl || null,
    };
  }

  const meta = user.user_metadata || {};
  const email = user.email || "";
  const emailPrefix = email.split("@")[0] || "builder";
  const displayName =
    meta.full_name ||
    meta.name ||
    [meta.first_name, meta.last_name].filter(Boolean).join(" ") ||
    emailPrefix;

  const presetIdx = deterministicIndex(user.id, AVATAR_PRESETS.length);
  const avatarId = AVATAR_PRESETS[presetIdx];
  const avatarBg = AVATAR_BGS[presetIdx];
  const initials = buildInitials(displayName);
  const baseHandle = slugifyHandle(meta.preferred_username || emailPrefix);

  let candidateHandle = baseHandle;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const rowPayload = {
      user_id: user.id,
      email,
      name: displayName,
      handle: candidateHandle,
      avatar_id: avatarId,
      initials,
      avatar_bg: avatarBg,
      role: "student",
      campus_id: null,
      notify_weekly_digest: false,
      ...(supportsAvatarUrlCol && googleAvatarUrl
        ? { avatar_url: googleAvatarUrl }
        : {}),
    };

    const selectCols = activeSelect;

    const { data: inserted, error: insertErr } = await supabase
      .from("builders")
      .insert(rowPayload)
      .select(selectCols)
      .single();

    if (!insertErr) {
      // Await welcome email before Vercel freezes the serverless response
      await sendWelcomeEmail({ email, name: displayName }).catch(() => {});
      return {
        ...inserted,
        avatar_url: inserted.avatar_url || googleAvatarUrl || null,
      };
    }

    if (supportsAvatarUrlCol && isMissingExtendedColumnError(insertErr)) {
      supportsAvatarUrlCol = false;
      activeSelect = BASE_BUILDER_SELECT;
      attempt -= 1;
      continue;
    }

    // 23505 = unique violation (handle collision or concurrent race on user_id)
    if (insertErr.code === "23505") {
      const { data: raced } = await supabase
        .from("builders")
        .select(selectCols)
        .eq("user_id", user.id)
        .maybeSingle();
      if (raced) {
        return {
          ...raced,
          avatar_url: raced.avatar_url || googleAvatarUrl || null,
        };
      }

      const suffix = String(Math.floor(100 + Math.random() * 900));
      candidateHandle = `${baseHandle.slice(0, 16)}_${suffix}`;
      continue;
    }

    throw insertErr;
  }

  throw new Error("Could not provision unique builder handle.");
}

export async function getBuilderProfilePayload(supabase, user) {
  const builder = await provisionBuilderForUser(supabase, user);

  const [campusRes, ownProductsRes, collabProductsRes, upvotesRes] = await Promise.all([
    builder.campus_id
      ? supabase
          .from("campuses")
          .select("slug")
          .eq("id", builder.campus_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("products")
      .select("id")
      .eq("submitted_by", builder.id)
      .eq("status", "approved"),
    supabase
      .from("product_collaborators")
      .select("product_id, products!inner(id, status)")
      .eq("builder_id", builder.id)
      .eq("products.status", "approved"),
    supabase
      .from("upvotes")
      .select("product_id, products(slug)")
      .eq("builder_id", builder.id),
  ]);

  const uniqueProductIds = new Set(
    (ownProductsRes.data || []).map((p) => p.id)
  );
  if (!collabProductsRes.error) {
    for (const c of collabProductsRes.data || []) {
      if (c.product_id) uniqueProductIds.add(c.product_id);
    }
  }

  const upvotedProductSlugs = (upvotesRes.data || [])
    .map((u) => u.products?.slug)
    .filter(Boolean);

  return mapBuilderToProfile(builder, user, campusRes.data?.slug || null, {
    submittedCount: uniqueProductIds.size,
    upvotedCount: upvotedProductSlugs.length,
    upvotedProductSlugs,
  });
}

export async function updateBuilderProfile(supabase, user, patch) {
  await provisionBuilderForUser(supabase, user);

  const updates = {};
  let affectsPublicDirectory = false;

  if (typeof patch.name === "string" && patch.name.trim()) {
    updates.name = patch.name.trim().slice(0, 80);
    updates.initials = buildInitials(updates.name);
    affectsPublicDirectory = true;
  }

  if (typeof patch.handle === "string" && patch.handle.trim()) {
    updates.handle = slugifyHandle(patch.handle);
    affectsPublicDirectory = true;
  }

  if ("avatarUrl" in patch) {
    if (patch.avatarUrl === null || patch.avatarUrl === "") {
      // Reset back to Google Auth photo
      updates.avatar_url = extractGoogleAvatarUrl(user);
    } else if (
      typeof patch.avatarUrl === "string" &&
      /^https?:\/\//i.test(patch.avatarUrl.trim())
    ) {
      updates.avatar_url = patch.avatarUrl.trim().slice(0, 500);
    }
    affectsPublicDirectory = true;
  }

  if (typeof patch.quote === "string") {
    updates.quote = patch.quote.trim().slice(0, 240) || null;
    affectsPublicDirectory = true;
  }

  if (typeof patch.xHandle === "string") {
    updates.x_handle =
      patch.xHandle.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "").split("/")[0].slice(0, 40) || null;
    affectsPublicDirectory = true;
  }

  if (typeof patch.githubHandle === "string") {
    updates.github_handle =
      patch.githubHandle.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").split("/")[0].slice(0, 40) || null;
    affectsPublicDirectory = true;
  }

  if (typeof patch.linkedinUrl === "string") {
    const rawLi = patch.linkedinUrl.trim().slice(0, 160);
    updates.linkedin_url = rawLi || null;
    affectsPublicDirectory = true;
  }

  if (typeof patch.websiteUrl === "string") {
    const rawWeb = patch.websiteUrl.trim().slice(0, 160);
    updates.website_url = rawWeb || null;
    affectsPublicDirectory = true;
  }

  if (typeof patch.publicProfile === "boolean") {
    updates.public_profile = patch.publicProfile;
    affectsPublicDirectory = true;
  }

  if ("campusSlug" in patch) {
    if (!patch.campusSlug) {
      updates.campus_id = null;
    } else {
      const { data: campus, error: campusErr } = await supabase
        .from("campuses")
        .select("id")
        .eq("slug", patch.campusSlug)
        .maybeSingle();
      if (campusErr) throw campusErr;
      if (campus) {
        updates.campus_id = campus.id;
        updates.custom_campus_request = null;
      }
    }
    affectsPublicDirectory = true;
  }

  if ("customCampusRequest" in patch) {
    const trimmed =
      typeof patch.customCampusRequest === "string"
        ? patch.customCampusRequest.trim().slice(0, 120)
        : null;
    updates.custom_campus_request = trimmed || null;
  }

  if (patch.notifications && typeof patch.notifications === "object") {
    if (typeof patch.notifications.upvotes === "boolean") {
      updates.notify_upvotes = patch.notifications.upvotes;
    }
    if (typeof patch.notifications.approvals === "boolean") {
      updates.notify_approvals = patch.notifications.approvals;
    }
    if (typeof patch.notifications.weeklyDigest === "boolean") {
      updates.notify_weekly_digest = patch.notifications.weeklyDigest;
    }
  }

  if (Object.keys(updates).length > 0) {
    let { error: updateErr } = await supabase
      .from("builders")
      .update(updates)
      .eq("user_id", user.id);

    // Graceful retry without social handle columns if migration 0008 hasn't been run yet
    if (updateErr && isMissingExtendedColumnError(updateErr)) {
      const safeUpdates = { ...updates };
      delete safeUpdates.x_handle;
      delete safeUpdates.github_handle;
      delete safeUpdates.linkedin_url;
      delete safeUpdates.website_url;
      if (Object.keys(safeUpdates).length > 0) {
        const retry = await supabase
          .from("builders")
          .update(safeUpdates)
          .eq("user_id", user.id);
        updateErr = retry.error;
      } else {
        updateErr = null;
      }
    }

    if (updateErr) throw updateErr;
  }

  const profile = await getBuilderProfilePayload(supabase, user);
  return { profile, affectsPublicDirectory };
}
