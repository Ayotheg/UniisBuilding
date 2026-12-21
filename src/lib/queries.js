import { cacheLife, cacheTag } from "next/cache";
import { CAMPUSES } from "@/data/campuses";
import { PRODUCTS, CATEGORIES } from "@/data/products";
import { BUILDERS } from "@/data/builders";
import { STORIES } from "@/data/stories";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import {
  fetchAllBuilders,
  fetchBuilderByHandle,
  fetchBuilders,
  fetchCampusBySlug,
  fetchCampuses,
  fetchFooterCommunities,
  fetchLeaderboard,
  fetchProducts,
  fetchProductsByCampus,
  fetchStories,
} from "@/backend/repositories/directory.repo";

/**
 * Contract Bridge: Public Directory Queries
 *
 * - Keeps the exact return shapes expected by all UI components.
 * - Uses Supabase (`src/backend/repositories/directory.repo.js`) when
 *   NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are set.
 * - Automatically falls back to mock fixtures in `src/data/*` if env vars
 *   are missing, so frontend-only development never breaks.
 */

export function getCategories() {
  return CATEGORIES;
}

// ---- Mock fallbacks (used when Supabase env vars are not configured) ----

function getMockCampuses() {
  return CAMPUSES.map((campus) => {
    const campusProducts = PRODUCTS.filter((p) => p.campusSlug === campus.slug);
    const totalUpvotes = campusProducts.reduce((sum, p) => sum + p.upvotes, 0);
    return {
      ...campus,
      productCount: campusProducts.length,
      totalUpvotes,
    };
  });
}

function getMockLeaderboard(metric = "products") {
  const campuses = getMockCampuses();
  return [...campuses].sort((a, b) => {
    if (metric === "upvotes") {
      return b.totalUpvotes - a.totalUpvotes || b.productCount - a.productCount;
    }
    return b.productCount - a.productCount || b.totalUpvotes - a.totalUpvotes;
  });
}

function getMockCampus(slug) {
  const all = getMockLeaderboard("products");
  const index = all.findIndex((c) => c.slug === slug);
  if (index === -1) return null;
  return {
    ...all[index],
    rank: index + 1,
  };
}

function getMockProducts() {
  const campusMap = Object.fromEntries(CAMPUSES.map((c) => [c.slug, c]));
  return [...PRODUCTS]
    .sort((a, b) => b.upvotes - a.upvotes)
    .map((p) => ({
      ...p,
      campusShort: campusMap[p.campusSlug]?.short || p.campusSlug.toUpperCase(),
      campusColor: campusMap[p.campusSlug]?.color || "#0B0C0E",
    }));
}

function getMockProductsByCampus(slug, category = null) {
  const all = getMockProducts().filter((p) => p.campusSlug === slug);
  if (!category || category === "all") return all;
  return all.filter((p) => p.category === category);
}

function getMockBuilders(campusSlug = null) {
  const campusMap = Object.fromEntries(CAMPUSES.map((c) => [c.slug, c]));
  const productMap = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));
  const list = campusSlug
    ? BUILDERS.filter((b) => b.campusSlug === campusSlug)
    : BUILDERS;

  return list.map((b) => ({
    ...b,
    avatarUrl: b.avatarUrl || null,
    campusShort: campusMap[b.campusSlug]?.short || b.campusSlug.toUpperCase(),
    campusColor: campusMap[b.campusSlug]?.color || "#0B0C0E",
    products: (b.productSlugs || [])
      .map((s) => productMap[s])
      .filter(Boolean),
  }));
}

function getMockBuilderByHandle(handle) {
  if (!handle) return null;
  const lower = handle.toLowerCase();
  const all = getMockBuilders();
  return all.find((b) => b.handle.toLowerCase() === lower) || null;
}

function getMockStories() {
  const productMap = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));
  const campusMap = Object.fromEntries(CAMPUSES.map((c) => [c.slug, c]));
  const builderMap = Object.fromEntries(BUILDERS.map((b) => [b.handle, b]));

  return STORIES.map((story) => {
    const prod = productMap[story.productSlug] || null;
    const campus = campusMap[story.campusSlug] || null;
    const builder = builderMap[story.builderHandle] || null;
    return {
      ...story,
      avatarUrl:
        story.portraitUrl || story.avatarUrl || builder?.avatarUrl || null,
      campusColor: campus?.color || "#0B0C0E",
      product: prod
        ? {
            ...prod,
            campusShort: campus?.short || story.campusShort,
            campusColor: campus?.color || "#0B0C0E",
          }
        : null,
    };
  });
}

async function withFallback(liveFn, mockFn, label) {
  if (!isSupabaseConfigured()) {
    return mockFn();
  }
  try {
    return await liveFn();
  } catch (err) {
    console.warn(`[UniBuilds] Supabase query "${label}" failed; falling back to mock data:`, err?.message || err);
    return mockFn();
  }
}

// ---- Exported Public Directory Queries ----

export async function getFooterCommunities() {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory");
  return withFallback(
    fetchFooterCommunities,
    () => [],
    "getFooterCommunities"
  );
}

export async function getCampuses() {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "leaderboard");
  return withFallback(fetchCampuses, getMockCampuses, "getCampuses");
}

export async function getCampus(slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "leaderboard");
  return withFallback(
    () => fetchCampusBySlug(slug),
    () => getMockCampus(slug),
    `getCampus(${slug})`
  );
}

export async function getLeaderboard(metric = "products") {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "leaderboard");
  return withFallback(
    () => fetchLeaderboard(metric),
    () => getMockLeaderboard(metric),
    `getLeaderboard(${metric})`
  );
}

export async function getProducts() {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "products");
  return withFallback(fetchProducts, getMockProducts, "getProducts");
}

export async function getProductBySlug(slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "products");
  const products = await getProducts();
  return products.find((p) => p.slug === slug) || null;
}

export async function getProductsByCampus(slug, category = null) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "products");
  return withFallback(
    () => fetchProductsByCampus(slug, category),
    () => getMockProductsByCampus(slug, category),
    `getProductsByCampus(${slug})`
  );
}

export async function getCampusCategoryCounts(slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "products");
  const campusProducts = await getProductsByCampus(slug);
  return CATEGORIES.map((cat) => ({
    ...cat,
    count: campusProducts.filter((p) => p.category === cat.slug).length,
  })).filter((c) => c.count > 0);
}

export async function getBuilders(campusSlug = null) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "builders");
  return withFallback(
    () => fetchBuilders(campusSlug),
    () => getMockBuilders(campusSlug),
    `getBuilders(${campusSlug || "all"})`
  );
}

export async function getAllBuilders(campusSlug = null) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "builders");
  return withFallback(
    () => fetchAllBuilders(campusSlug),
    () => getMockBuilders(campusSlug),
    `getAllBuilders(${campusSlug || "all"})`
  );
}

export async function getBuilderByHandle(handle) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "builders");
  return withFallback(
    () => fetchBuilderByHandle(handle),
    () => getMockBuilderByHandle(handle),
    `getBuilderByHandle(${handle})`
  );
}

export async function getStories() {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "stories");
  return withFallback(fetchStories, getMockStories, "getStories");
}

export async function getStoryBySlug(slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("directory", "stories");
  const stories = await getStories();
  return stories.find((s) => s.slug === slug) || null;
}
