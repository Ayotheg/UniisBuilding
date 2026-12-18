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

const FULL_BUILDER_SELECT = `${BASE_BUILDER_SELECT}, avatar_url`;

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

function isMissingAvatarUrlColumnError(err) {
  const msg = String(err?.message || "").toLowerCase();
  return msg.includes("avatar_url");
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

  // Safe fallback if migration 0007 (`avatar_url`) hasn't been executed yet
  if (fetchErr && isMissingAvatarUrlColumnError(fetchErr)) {
    supportsAvatarUrlCol = false;
    const retry = await supabase
      .from("builders")
      .select(BASE_BUILDER_SELECT)
      .eq("user_id", user.id)
      .maybeSingle();
    existing = retry.data;
    fetchErr = retry.error;
  }

  if (fetchErr) throw fetchErr;

  if (existing) {
    // Keep stored Google profile photo synced if column exists
    if (
      supportsAvatarUrlCol &&
      googleAvatarUrl &&
      existing.avatar_url !== googleAvatarUrl
    ) {
      const { data: synced } = await supabase
        .from("builders")
        .update({ avatar_url: googleAvatarUrl })
        .eq("id", existing.id)
        .select(FULL_BUILDER_SELECT)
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
      ...(supportsAvatarUrlCol && googleAvatarUrl
        ? { avatar_url: googleAvatarUrl }
        : {}),
    };

    const selectCols = supportsAvatarUrlCol
      ? FULL_BUILDER_SELECT
      : BASE_BUILDER_SELECT;

    const { data: inserted, error: insertErr } = await supabase
      .from("builders")
      .insert(rowPayload)
      .select(selectCols)
      .single();

    if (!insertErr) {
      return {
        ...inserted,
        avatar_url: inserted.avatar_url || googleAvatarUrl || null,
      };
    }

    if (supportsAvatarUrlCol && isMissingAvatarUrlColumnError(insertErr)) {
      supportsAvatarUrlCol = false;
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

  const [campusRes, productsCountRes, upvotesRes] = await Promise.all([
    builder.campus_id
      ? supabase
          .from("campuses")
          .select("slug")
          .eq("id", builder.campus_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("submitted_by", builder.id),
    supabase
      .from("upvotes")
      .select("product_id, products(slug)")
      .eq("builder_id", builder.id),
  ]);

  const upvotedProductSlugs = (upvotesRes.data || [])
    .map((u) => u.products?.slug)
    .filter(Boolean);

  return mapBuilderToProfile(builder, user, campusRes.data?.slug || null, {
    submittedCount: productsCountRes.count ?? 0,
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

  if (typeof patch.quote === "string") {
    updates.quote = patch.quote.trim().slice(0, 240) || null;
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
    const { error: updateErr } = await supabase
      .from("builders")
      .update(updates)
      .eq("user_id", user.id);

    if (updateErr) throw updateErr;
  }

  const profile = await getBuilderProfilePayload(supabase, user);
  return { profile, affectsPublicDirectory };
}
