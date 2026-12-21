import { createPublicSupabaseClient } from "../supabase/server";
import { toOptimizedLogoUrl } from "../media/imagekit";

/**
 * Mappers convert Postgres snake_case rows into the exact camelCase shapes
 * expected by UniBuilds UI components (zero JSX rewrites).
 */

function mapProductRow(row, collaborators = []) {
  const campus = row.campuses || {};
  const builder = row.builders || {};

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description || null,
    altTo: row.alt_to || null,
    campusSlug: campus.slug || "",
    campusShort: campus.short || (campus.slug ? campus.slug.toUpperCase() : ""),
    campusColor: campus.color || "#0B0C0E",
    category: row.category,
    builderHandle: builder.handle || "",
    builderName: builder.name || "",
    collaborators,
    upvotes: row.upvote_count ?? 0,
    logo: toOptimizedLogoUrl(row.logo_url) || null,
    darkLogoWell: Boolean(row.dark_logo_well),
    url: row.live_url,
  };
}

export async function fetchCampuses() {
  const supabase = createPublicSupabaseClient();

  const [{ data: campuses, error: campusErr }, { data: communities, error: commErr }] =
    await Promise.all([
      supabase.from("campus_leaderboard").select("*"),
      supabase.from("communities").select("campus_id, name, url").order("name"),
    ]);

  if (campusErr) throw campusErr;
  if (commErr) throw commErr;

  const communitiesByCampus = new Map();
  for (const comm of communities || []) {
    const list = communitiesByCampus.get(comm.campus_id) || [];
    list.push({ name: comm.name, url: comm.url });
    communitiesByCampus.set(comm.campus_id, list);
  }

  return (campuses || []).map((c) => ({
    id: c.id,
    slug: c.slug,
    short: c.short,
    name: c.name,
    city: c.city,
    state: c.state,
    tagline: c.tagline || "",
    color: c.color || "#0B0C0E",
    trend: "flat",
    landmarks: c.landmarks || [],
    communities: communitiesByCampus.get(c.id) || [],
    productCount: c.product_count ?? 0,
    totalUpvotes: c.total_upvotes ?? 0,
    compositeScore: c.composite_score ?? 0,
  }));
}

export async function fetchFooterCommunities() {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("communities")
    .select("id, name, url, campuses ( slug, short )")
    .eq("status", "approved")
    .eq("is_footer_featured", true)
    .order("name", { ascending: true });

  // Graceful empty list if migration 0011 hasn't been executed yet
  if (error) {
    if (String(error.message || "").includes("is_footer_featured")) {
      return [];
    }
    throw error;
  }

  return (data || []).map((c) => ({
    id: c.id,
    name: c.name,
    url: c.url,
    campusSlug: c.campuses?.slug || "",
    campusShort: c.campuses?.short || "",
  }));
}

export async function fetchLeaderboard(metric = "products") {
  const supabase = createPublicSupabaseClient();
  const cutoffIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [campuses, recentProductsRes, recentUpvotesRes] = await Promise.all([
    fetchCampuses(),
    supabase
      .from("products")
      .select("campus_id")
      .eq("status", "approved")
      .gte("created_at", cutoffIso),
    supabase
      .from("upvotes")
      .select("products!inner(campus_id, status)")
      .eq("products.status", "approved")
      .gte("created_at", cutoffIso),
  ]);

  const recentProductsByCampus = new Map();
  if (!recentProductsRes.error) {
    for (const row of recentProductsRes.data || []) {
      if (!row.campus_id) continue;
      recentProductsByCampus.set(
        row.campus_id,
        (recentProductsByCampus.get(row.campus_id) || 0) + 1
      );
    }
  }

  const recentUpvotesByCampus = new Map();
  if (!recentUpvotesRes.error) {
    for (const row of recentUpvotesRes.data || []) {
      const cid = row.products?.campus_id;
      if (!cid) continue;
      recentUpvotesByCampus.set(cid, (recentUpvotesByCampus.get(cid) || 0) + 1);
    }
  }

  const compare = (a, b, prodKey, upKey) => {
    if (metric === "upvotes") {
      return (
        b[upKey] - a[upKey] ||
        b[prodKey] - a[prodKey] ||
        (a.slug || "").localeCompare(b.slug || "")
      );
    }
    return (
      b[prodKey] - a[prodKey] ||
      b[upKey] - a[upKey] ||
      (a.slug || "").localeCompare(b.slug || "")
    );
  };

  const enriched = campuses.map((c) => ({
    ...c,
    prevProductCount: Math.max(
      0,
      (c.productCount ?? 0) - (recentProductsByCampus.get(c.id) || 0)
    ),
    prevTotalUpvotes: Math.max(
      0,
      (c.totalUpvotes ?? 0) - (recentUpvotesByCampus.get(c.id) || 0)
    ),
  }));

  const currentSorted = [...enriched].sort((a, b) =>
    compare(a, b, "productCount", "totalUpvotes")
  );
  const previousSorted = [...enriched].sort((a, b) =>
    compare(a, b, "prevProductCount", "prevTotalUpvotes")
  );

  const prevRankById = new Map(
    previousSorted.map((c, idx) => [c.id, idx + 1])
  );

  return currentSorted.map((c, idx) => {
    const currentRank = idx + 1;
    const prevRank = prevRankById.get(c.id) ?? currentRank;
    const rankDelta = prevRank - currentRank;
    const trend =
      rankDelta > 0 ? "up" : rankDelta < 0 ? "down" : "flat";

    return {
      ...c,
      trend,
      rankDelta,
    };
  });
}

export async function fetchCampusBySlug(slug) {
  const all = await fetchLeaderboard("products");
  const index = all.findIndex((c) => c.slug === slug);
  if (index === -1) return null;
  return {
    ...all[index],
    rank: index + 1,
  };
}

export async function fetchProducts() {
  const supabase = createPublicSupabaseClient();

  const fetchCollaboratorRows = async () => {
    try {
      let res = await supabase
        .from("product_collaborators")
        .select(
          "product_id, role_label, builders:builder_id ( handle, name, initials, avatar_bg, avatar_url, campuses:campus_id ( slug, short, color ) )"
        );
      if (
        res.error &&
        (res.error.code === "42501" ||
          /avatar_url|permission denied/i.test(String(res.error.message || "")))
      ) {
        res = await supabase
          .from("product_collaborators")
          .select(
            "product_id, role_label, builders:builder_id ( handle, name, initials, avatar_bg, campuses:campus_id ( slug, short, color ) )"
          );
      }
      if (res.error) return [];
      return res.data || [];
    } catch {
      return [];
    }
  };

  const [{ data, error }, collabRows] = await Promise.all([
    supabase
      .from("products")
      .select(
        `
      id,
      slug,
      name,
      tagline,
      description,
      alt_to,
      category,
      live_url,
      logo_url,
      dark_logo_well,
      upvote_count,
      campuses ( slug, short, color ),
      builders:submitted_by ( name, handle )
    `
      )
      .eq("status", "approved")
      .order("upvote_count", { ascending: false })
      .order("name", { ascending: true }),
    fetchCollaboratorRows(),
  ]);

  if (error) throw error;

  const collabsByProductId = new Map();
  for (const row of collabRows) {
    const b = row.builders;
    if (!b?.handle) continue;
    const list = collabsByProductId.get(row.product_id) || [];
    list.push({
      handle: b.handle,
      name: b.name || b.handle,
      initials: b.initials || (b.name || b.handle).slice(0, 2).toUpperCase(),
      avatarBg: b.avatar_bg || "#181A1F",
      avatarUrl: b.avatar_url || null,
      campusSlug: b.campuses?.slug || "",
      campusShort: b.campuses?.short || "",
      campusColor: b.campuses?.color || "#0B0C0E",
      roleLabel: row.role_label || "Co-builder",
    });
    collabsByProductId.set(row.product_id, list);
  }

  return (data || []).map((row) =>
    mapProductRow(row, collabsByProductId.get(row.id) || [])
  );
}

export async function fetchProductsByCampus(slug, category = null) {
  const supabase = createPublicSupabaseClient();

  const { data: campus, error: campusErr } = await supabase
    .from("campuses")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (campusErr) throw campusErr;
  if (!campus) return [];

  let query = supabase
    .from("products")
    .select(
      `
      id,
      slug,
      name,
      tagline,
      description,
      alt_to,
      category,
      live_url,
      logo_url,
      dark_logo_well,
      upvote_count,
      campuses ( slug, short, color ),
      builders:submitted_by ( name, handle )
    `
    )
    .eq("campus_id", campus.id)
    .eq("status", "approved")
    .order("upvote_count", { ascending: false })
    .order("name", { ascending: true });

  if (category && category !== "all") {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((row) => mapProductRow(row, []));
}

async function queryPublicBuildersRows(supabase, handle = null) {
  const baseCols =
    "id, handle, name, avatar_id, initials, avatar_bg, campus_id, quote, featured_product, is_featured";
  const avatarCols = `${baseCols}, avatar_url`;
  const fullCols = `${avatarCols}, x_handle, github_handle, linkedin_url, website_url`;

  const run = (cols) => {
    let q = supabase.from("public_builders").select(cols);
    if (handle) {
      q = q.eq("handle", String(handle).toLowerCase()).maybeSingle();
    } else {
      q = q.order("created_at", { ascending: true });
    }
    return q;
  };

  let res = await run(fullCols);
  if (
    res.error &&
    (res.error.code === "42501" ||
      /x_handle|github_handle|linkedin_url|website_url|avatar_url|permission denied/i.test(
        String(res.error.message || "")
      ))
  ) {
    res = await run(avatarCols);
    if (
      res.error &&
      (res.error.code === "42501" ||
        /avatar_url|permission denied/i.test(String(res.error.message || "")))
    ) {
      res = await run(baseCols);
    }
  }
  return res;
}

function collectBuilderProducts(products, handle) {
  const lower = (handle || "").toLowerCase();
  const matched = [];
  for (const p of products) {
    if ((p.builderHandle || "").toLowerCase() === lower) {
      matched.push({ ...p, builderRole: "Creator" });
    } else if (
      (p.collaborators || []).some(
        (c) => (c.handle || "").toLowerCase() === lower
      )
    ) {
      matched.push({ ...p, builderRole: "Co-builder" });
    }
  }
  return matched;
}

export async function fetchAllBuilders(campusSlug = null) {
  const supabase = createPublicSupabaseClient();

  const [
    { data: builders, error: buildersErr },
    { data: campuses, error: campusesErr },
    products,
  ] = await Promise.all([
    queryPublicBuildersRows(supabase),
    supabase.from("campuses").select("id, slug, short, name, color"),
    fetchProducts(),
  ]);

  if (buildersErr) throw buildersErr;
  if (campusesErr) throw campusesErr;

  const campusById = new Map((campuses || []).map((c) => [c.id, c]));

  // O(P) single-pass index of products per builder handle (creators + co-builders)
  const productsByHandle = new Map();
  const pushForHandle = (handle, entry) => {
    const key = (handle || "").toLowerCase();
    if (!key) return;
    const list = productsByHandle.get(key) || [];
    list.push(entry);
    productsByHandle.set(key, list);
  };

  for (const p of products) {
    pushForHandle(p.builderHandle, { ...p, builderRole: "Creator" });
    for (const c of p.collaborators || []) {
      if ((c.handle || "").toLowerCase() !== (p.builderHandle || "").toLowerCase()) {
        pushForHandle(c.handle, { ...p, builderRole: "Co-builder" });
      }
    }
  }

  let mapped = (builders || []).map((b) => {
    const campus = campusById.get(b.campus_id) || {};
    const builderProducts =
      productsByHandle.get((b.handle || "").toLowerCase()) || [];
    const totalUpvotes = builderProducts.reduce(
      (sum, p) => sum + (p.upvotes || 0),
      0
    );
    return {
      id: b.id,
      handle: b.handle,
      name: b.name,
      campusSlug: campus.slug || "",
      campusShort: campus.short || "",
      campusName: campus.name || "",
      campusColor: campus.color || "#0B0C0E",
      quote: b.quote || "",
      featuredProduct:
        b.featured_product || builderProducts[0]?.name || "Campus Build",
      moreCount: Math.max(0, builderProducts.length - 1),
      totalUpvotes,
      productSlugs: builderProducts.map((p) => p.slug),
      products: builderProducts,
      initials: b.initials || b.name.slice(0, 2).toUpperCase(),
      avatarBg: b.avatar_bg || "#181A1F",
      avatarUrl: b.avatar_url || null,
      xHandle: b.x_handle || "",
      githubHandle: b.github_handle || "",
      linkedinUrl: b.linkedin_url || "",
      websiteUrl: b.website_url || "",
      isFeatured: Boolean(b.is_featured),
    };
  });

  if (campusSlug) {
    mapped = mapped.filter((b) => b.campusSlug === campusSlug);
  }

  // Deterministic sort: featured first, then highest peer upvotes, then shipped count, then handle
  mapped.sort(
    (a, b) =>
      Number(b.isFeatured) - Number(a.isFeatured) ||
      b.totalUpvotes - a.totalUpvotes ||
      b.products.length - a.products.length ||
      (a.handle || "").localeCompare(b.handle || "")
  );

  return mapped;
}

export async function fetchBuilders(campusSlug = null) {
  const all = await fetchAllBuilders(campusSlug);
  if (campusSlug) return all;

  // Homepage "Meet the Builders": only builders with >= 1 approved product,
  // admin-featured first, then top upvoted, capped at 8.
  const qualified = all.filter((b) => b.products.length > 0);
  return qualified.slice(0, 8);
}

export async function fetchBuilderByHandle(handle) {
  if (!handle) return null;
  const supabase = createPublicSupabaseClient();

  const [
    { data: b, error: builderErr },
    { data: campuses, error: campusesErr },
    products,
  ] = await Promise.all([
    queryPublicBuildersRows(supabase, handle),
    supabase.from("campuses").select("id, slug, short, name, color"),
    fetchProducts(),
  ]);

  if (builderErr) throw builderErr;
  if (campusesErr) throw campusesErr;
  if (!b) return null;

  const campusById = new Map((campuses || []).map((c) => [c.id, c]));
  const campus = campusById.get(b.campus_id) || {};
  const builderProducts = collectBuilderProducts(products, b.handle);

  return {
    id: b.id,
    handle: b.handle,
    name: b.name,
    campusSlug: campus.slug || "",
    campusShort: campus.short || "",
    campusName: campus.name || "",
    campusColor: campus.color || "#0B0C0E",
    quote: b.quote || "",
    featuredProduct:
      b.featured_product || builderProducts[0]?.name || "Campus Build",
    moreCount: Math.max(0, builderProducts.length - 1),
    productSlugs: builderProducts.map((p) => p.slug),
    products: builderProducts,
    initials: b.initials || b.name.slice(0, 2).toUpperCase(),
    avatarBg: b.avatar_bg || "#181A1F",
    avatarUrl: b.avatar_url || null,
    xHandle: b.x_handle || "",
    githubHandle: b.github_handle || "",
    linkedinUrl: b.linkedin_url || "",
    websiteUrl: b.website_url || "",
    isFeatured: Boolean(b.is_featured),
  };
}

export async function fetchStories() {
  const supabase = createPublicSupabaseClient();
  const buildStorySelect = ({ withViews, withAvatars }) => `
      ${withViews ? "view_count," : ""}
      ${withAvatars ? "portrait_url," : ""}
      id,
      slug,
      quote,
      title,
      content_md,
      read_time,
      portrait_bg,
      published_at,
      builders:builder_id ( name, initials, handle${withAvatars ? ", avatar_url" : ""} ),
      campuses:campus_id ( slug, short, color ),
      products:featured_product_id (
        id,
        slug,
        name,
        tagline,
        description,
        alt_to,
        category,
        live_url,
        logo_url,
        dark_logo_well,
        upvote_count,
        campuses ( slug, short, color ),
        builders:submitted_by ( name, handle )
      )
    `;

  let withViews = true;
  let withAvatars = true;

  let { data, error } = await supabase
    .from("stories")
    .select(buildStorySelect({ withViews, withAvatars }))
    .eq("status", "published")
    .order("published_at", { ascending: false });

  // Safe fallbacks if migrations 0005 (`view_count`) or 0007 (`avatar_url`/`portrait_url`) haven't been run or granted yet
  for (let retryIdx = 0; retryIdx < 2 && error; retryIdx += 1) {
    const errMsg = String(error.message || "");
    if (withViews && errMsg.includes("view_count")) {
      withViews = false;
    } else if (
      withAvatars &&
      (error.code === "42501" ||
        /avatar_url|portrait_url|permission denied/i.test(errMsg))
    ) {
      withAvatars = false;
    } else {
      break;
    }

    const retry = await supabase
      .from("stories")
      .select(buildStorySelect({ withViews, withAvatars }))
      .eq("status", "published")
      .order("published_at", { ascending: false });
    data = retry.data;
    error = retry.error;
  }

  if (error) throw error;

  return (data || []).map((s) => {
    const builder = s.builders || {};
    const campus = s.campuses || {};
    const firstName = (builder.name || "Builder").split(" ")[0];
    const prod = s.products ? mapProductRow(s.products) : null;

    return {
      id: s.id,
      slug: s.slug,
      quote: s.quote,
      title: s.title || null,
      contentMd: s.content_md || null,
      author: firstName,
      authorFullName: builder.name || firstName,
      builderHandle: builder.handle || null,
      campusShort: campus.short || "",
      campusSlug: campus.slug || "",
      campusColor: campus.color || "#0B0C0E",
      productSlug: prod?.slug || null,
      readTime: s.read_time || "4 min read",
      views: typeof s.view_count === "number" ? s.view_count : 0,
      initials: builder.initials || firstName.slice(0, 2).toUpperCase(),
      avatarUrl: s.portrait_url || builder.avatar_url || null,
      portraitBg: s.portrait_bg || "#1F2937",
      product: prod,
    };
  });
}
