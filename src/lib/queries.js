import { CAMPUSES } from "@/data/campuses";
import { PRODUCTS, CATEGORIES } from "@/data/products";
import { BUILDERS } from "@/data/builders";
import { STORIES } from "@/data/stories";

export function getCategories() {
  return CATEGORIES;
}

export function getCampuses() {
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

export function getCampus(slug) {
  const all = getLeaderboard("products");
  const index = all.findIndex((c) => c.slug === slug);
  if (index === -1) return null;
  return {
    ...all[index],
    rank: index + 1,
  };
}

export function getLeaderboard(metric = "products") {
  const campuses = getCampuses();
  return [...campuses].sort((a, b) => {
    if (metric === "upvotes") {
      return b.totalUpvotes - a.totalUpvotes || b.productCount - a.productCount;
    }
    return b.productCount - a.productCount || b.totalUpvotes - a.totalUpvotes;
  });
}

export function getProducts() {
  const campusMap = Object.fromEntries(CAMPUSES.map((c) => [c.slug, c]));
  return [...PRODUCTS]
    .sort((a, b) => b.upvotes - a.upvotes)
    .map((p) => ({
      ...p,
      campusShort: campusMap[p.campusSlug]?.short || p.campusSlug.toUpperCase(),
      campusColor: campusMap[p.campusSlug]?.color || "#0B0C0E",
    }));
}

export function getProductsByCampus(slug, category = null) {
  const all = getProducts().filter((p) => p.campusSlug === slug);
  if (!category || category === "all") return all;
  return all.filter((p) => p.category === category);
}

export function getCampusCategoryCounts(slug) {
  const campusProducts = PRODUCTS.filter((p) => p.campusSlug === slug);
  return CATEGORIES.map((cat) => ({
    ...cat,
    count: campusProducts.filter((p) => p.category === cat.slug).length,
  })).filter((c) => c.count > 0);
}

export function getBuilders(campusSlug = null) {
  const campusMap = Object.fromEntries(CAMPUSES.map((c) => [c.slug, c]));
  const productMap = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));
  const list = campusSlug
    ? BUILDERS.filter((b) => b.campusSlug === campusSlug)
    : BUILDERS;

  return list.map((b) => ({
    ...b,
    campusShort: campusMap[b.campusSlug]?.short || b.campusSlug.toUpperCase(),
    campusColor: campusMap[b.campusSlug]?.color || "#0B0C0E",
    products: (b.productSlugs || [])
      .map((s) => productMap[s])
      .filter(Boolean),
  }));
}

export function getStories() {
  const productMap = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));
  const campusMap = Object.fromEntries(CAMPUSES.map((c) => [c.slug, c]));

  return STORIES.map((story) => {
    const prod = productMap[story.productSlug] || null;
    const campus = campusMap[story.campusSlug] || null;
    return {
      ...story,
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
