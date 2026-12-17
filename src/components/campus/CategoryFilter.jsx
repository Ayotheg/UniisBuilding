"use client";

import { usePathname, useRouter } from "next/navigation";

export default function CategoryFilter({
  categories,
  totalCount,
  activeCategory,
}) {
  const router = useRouter();
  const pathname = usePathname();

  const selectCategory = (slug) => {
    const nextUrl =
      !slug || slug === "all" ? pathname : `${pathname}?category=${slug}`;
    router.replace(nextUrl, { scroll: false });
  };

  return (
    <div
      role="tablist"
      aria-label="Filter products by category"
      className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeCategory === "all"}
        onClick={() => selectCategory("all")}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
          activeCategory === "all"
            ? "bg-[#0B0C0E] text-white"
            : "bg-[#EFEFF2] text-[#3F4450] hover:bg-[#E5E7EB] hover:text-[#0B0C0E]"
        }`}
      >
        <span>All</span>
        <span
          className={`font-numbers tabular-nums text-[12px] ${
            activeCategory === "all" ? "text-white/75" : "text-[#6B7280]"
          }`}
        >
          {totalCount}
        </span>
      </button>

      {categories.map((cat) => {
        const isActive = activeCategory === cat.slug;
        return (
          <button
            key={cat.slug}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => selectCategory(cat.slug)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isActive
                ? "bg-[#0B0C0E] text-white"
                : "bg-[#EFEFF2] text-[#3F4450] hover:bg-[#E5E7EB] hover:text-[#0B0C0E]"
            }`}
          >
            <span>{cat.label}</span>
            <span
              className={`font-numbers tabular-nums text-[12px] ${
                isActive ? "text-white/75" : "text-[#6B7280]"
              }`}
            >
              {cat.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
