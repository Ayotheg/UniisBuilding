"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight } from "@phosphor-icons/react";
import CategoryFilter from "@/components/campus/CategoryFilter";
import ProductRow from "@/components/campus/ProductRow";

export default function CampusProductFeed({
  campusShort,
  products,
  allCategories,
}) {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category") || "all";

  const categoriesWithCounts = allCategories.map((cat) => ({
    ...cat,
    count: products.filter((p) => p.category === cat.slug).length,
  }));

  const filtered =
    activeCategory === "all"
      ? products
      : products.filter((p) => p.category === activeCategory);

  const activeCategoryLabel =
    allCategories.find((c) => c.slug === activeCategory)?.label ||
    activeCategory;

  return (
    <section className="space-y-6">
      <CategoryFilter
        categories={categoriesWithCounts}
        totalCount={products.length}
        activeCategory={activeCategory}
      />

      {filtered.length > 0 ? (
        <div className="divide-y divide-[#E8E8EC] border-t border-b border-[#E8E8EC]">
          {filtered.map((product, idx) => (
            <ProductRow key={product.slug} product={product} index={idx} />
          ))}
        </div>
      ) : (
        <div className="card-ring relative overflow-hidden rounded-2xl bg-white px-6 py-14 text-center">
          <span
            aria-hidden="true"
            className="pointer-events-none select-none font-glyph-alt text-[64px] sm:text-[88px] font-extrabold leading-none tracking-[-0.04em] text-[#0B0C0E]/[0.06]"
          >
            {activeCategoryLabel}
          </span>
          <p className="mt-2 font-title text-[18px] font-bold text-[#0B0C0E]">
            Nothing shipped in {activeCategoryLabel} yet at {campusShort}.
          </p>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            Built a tool for this category? Put it on the board.
          </p>
          <div className="mt-5">
            <Link
              href="/discover#submit"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <span>Be the first</span>
              <ArrowUpRight size={15} weight="regular" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
