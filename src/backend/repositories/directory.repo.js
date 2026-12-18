import { createPublicSupabaseClient } from "../supabase/server";
import { toOptimizedLogoUrl } from "../media/imagekit";

/**
 * Mappers convert Postgres snake_case rows into the exact camelCase shapes
 * expected by UniBuilds UI components (zero JSX rewrites).
 */

function mapProductRow(row) {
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
    trend: c.trend || "up",
    landmarks: c.landmarks || [],
    communities: communitiesByCampus.get(c.id) || [],
    productCount: c.product_count ?? 0,
    totalUpvotes: c.total_upvotes ?? 0,
    compositeScore: c.composite_score ?? 0,
  }));
}

export async function fetchLeaderboard(metric = "products") {
  const campuses = await fetchCampuses();
  return [...campuses].sort((a, b) => {
    if (metric === "upvotes") {
      return b.totalUpvotes - a.totalUpvotes || b.productCount - a.productCount;
    }
    return b.productCount - a.productCount || b.totalUpvotes - a.totalUpvotes;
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
  const { data, error } = await supabase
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
    .order("upvote_count", { ascending: false });

  if (error) throw error;
  return (data || []).map(mapProductRow);
}

export async function fetchProductsByCampus(slug, category = null) {
  const all = await fetchProducts();
  const campusProducts = all.filter((p) => p.campusSlug === slug);
  if (!category || category === "all") return campusProducts;
  return campusProducts.filter((p) => p.category === category);
}

export async function fetchBuilders(campusSlug = null) {
  const supabase = createPublicSupabaseClient();

  const fetchBuildersRows = async () => {
    const baseCols =
      "id, handle, name, avatar_id, initials, avatar_bg, campus_id, quote, featured_product, is_featured";
    let res = await supabase
      .from("public_builders")
      .select(`${baseCols}, avatar_url`)
      .order("created_at", { ascending: true });

    // Safe fallback if migration 0007 (`avatar_url`) hasn't been executed yet
    if (res.error && String(res.error.message || "").includes("avatar_url")) {
      res = await supabase
        .from("public_builders")
        .select(baseCols)
        .order("created_at", { ascending: true });
    }
    return res;
  };

  const [
    { data: builders, error: buildersErr },
    { data: campuses, error: campusesErr },
    products,
  ] = await Promise.all([
    fetchBuildersRows(),
    supabase.from("campuses").select("id, slug, short, color"),
    fetchProducts(),
  ]);

  if (buildersErr) throw buildersErr;
  if (campusesErr) throw campusesErr;

  const campusById = new Map((campuses || []).map((c) => [c.id, c]));
  const productsByHandle = new Map();
  for (const p of products) {
    const list = productsByHandle.get(p.builderHandle) || [];
    list.push(p);
    productsByHandle.set(p.builderHandle, list);
  }

  let mapped = (builders || []).map((b) => {
    const campus = campusById.get(b.campus_id) || {};
    const builderProducts = productsByHandle.get(b.handle) || [];
    return {
      id: b.id,
      handle: b.handle,
      name: b.name,
      campusSlug: campus.slug || "",
      campusShort: campus.short || "",
      campusColor: campus.color || "#0B0C0E",
      quote: b.quote || "",
      featuredProduct:
        b.featured_product || builderProducts[0]?.name || "Campus Build",
      moreCount: builderProducts.length,
      productSlugs: builderProducts.map((p) => p.slug),
      products: builderProducts,
      initials: b.initials || b.name.slice(0, 2).toUpperCase(),
      avatarBg: b.avatar_bg || "#181A1F",
      avatarUrl: b.avatar_url || null,
      isFeatured: Boolean(b.is_featured),
    };
  });

  if (campusSlug) {
    mapped = mapped.filter((b) => b.campusSlug === campusSlug);
  } else {
    const featured = mapped.filter((b) => b.isFeatured);
    if (featured.length > 0) mapped = featured;
  }

  return mapped;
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

  // Safe fallbacks if migrations 0005 (`view_count`) or 0007 (`avatar_url`/`portrait_url`) haven't been run yet
  for (let retryIdx = 0; retryIdx < 2 && error; retryIdx += 1) {
    const errMsg = String(error.message || "");
    if (withViews && errMsg.includes("view_count")) {
      withViews = false;
    } else if (
      withAvatars &&
      (errMsg.includes("avatar_url") || errMsg.includes("portrait_url"))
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
