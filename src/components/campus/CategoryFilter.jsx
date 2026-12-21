"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Funnel,
  SquaresFour,
  Wallet,
  GraduationCap,
  MapPin,
  Storefront,
  Wrench,
  UsersThree,
  Shapes,
  Check,
  X,
} from "@phosphor-icons/react";

const FILTER_ICONS = {
  all: SquaresFour,
  finance: Wallet,
  education: GraduationCap,
  navigation: MapPin,
  commerce: Storefront,
  utilities: Wrench,
  social: UsersThree,
  others: Shapes,
};

const SORT_OPTIONS = [
  { key: "upvotes", label: "Most upvoted" },
  { key: "az", label: "Name (A–Z)" },
];

export default function CategoryFilter({
  categories,
  totalCount,
  activeCategory,
  activeSort = "upvotes",
  shownCount,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);

  const items = [
    { slug: "all", label: "All categories", shortLabel: "All", count: totalCount },
    ...categories.map((c) => ({ ...c, shortLabel: c.label })),
  ];

  const activeItem =
    items.find((i) => i.slug === activeCategory) || items[0];

  const hasActiveFilter = activeCategory !== "all" || activeSort !== "upvotes";

  const applyParams = (nextCat, nextSort) => {
    const params = new URLSearchParams();
    if (nextCat && nextCat !== "all") params.set("category", nextCat);
    if (nextSort && nextSort !== "upvotes") params.set("sort", nextSort);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  return (
    <>
      {/* Compact Single-Row Filter Bar (zero horizontal pill scrolling) */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-[14px] font-medium text-[#3F4450]">
            <span className="font-semibold text-[#0B0C0E]">
              {activeItem.shortLabel}
            </span>
            <span className="mx-1.5 text-[#CBD0DC]">·</span>
            <span className="font-numbers tabular-nums text-[#6B7280]">
              {shownCount ?? activeItem.count}{" "}
              {(shownCount ?? activeItem.count) === 1 ? "product" : "products"}
            </span>
          </p>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => applyParams("all", "upvotes")}
              className="inline-flex items-center gap-1 rounded-full bg-[#EFEFF2] px-2.5 py-0.5 text-[11.5px] font-medium text-[#525866] transition-colors duration-150 hover:bg-[#E4E6EC] hover:text-[#0B0C0E] cursor-pointer"
            >
              <span>Reset</span>
              <X size={11} weight="bold" />
            </button>
          )}
        </div>

        {/* Funnel Trigger Button */}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-expanded={sheetOpen}
          aria-haspopup="dialog"
          className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
            hasActiveFilter
              ? "bg-[#0B0C0E] text-white"
              : "card-ring bg-white text-[#0B0C0E] hover:bg-[#FAFAFC]"
          }`}
        >
          <Funnel
            size={15}
            weight={hasActiveFilter ? "fill" : "regular"}
          />
          <span>Filter</span>
          {hasActiveFilter && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]"
            />
          )}
        </button>
      </div>

      {/* Half-Height Bottom Sheet (z-[70] so it sits cleanly over the z-50 MobileDock) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/25 backdrop-blur-[1.5px] sm:items-end sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Filter and sort products"
          onClick={() => setSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1.25rem)",
            }}
            className="w-full max-w-lg max-h-[56dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white px-5 pt-3.5 shadow-2xl sm:rounded-3xl sm:pb-5"
          >
            {/* Subtle grab handle */}
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[#E2E4E9]" />

            {/* Sheet Header */}
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Funnel size={16} weight="bold" className="text-[#0B0C0E]" />
                <h2 className="font-title text-[17px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                  Filter & Sort
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      applyParams("all", "upvotes");
                      setSheetOpen(false);
                    }}
                    className="rounded-lg px-2 py-1 text-[12.5px] font-medium text-[#6B7280] hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close filter sheet"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer"
                >
                  <X size={17} weight="regular" />
                </button>
              </div>
            </div>

            {/* Sort By */}
            <div className="space-y-2">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Sort by
              </p>
              <div className="grid grid-cols-2 gap-2">
                {SORT_OPTIONS.map((opt) => {
                  const selected = activeSort === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => applyParams(activeCategory, opt.key)}
                      className={`flex h-9 items-center justify-between rounded-xl border px-3 text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                        selected
                          ? "border-[#0B0C0E] bg-[#0B0C0E] text-white"
                          : "border-[#E8E8EC] bg-white text-[#3F4450] hover:bg-[#FAFAFC]"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && <Check size={14} weight="bold" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categories Grid (all visible at once, zero side-scrolling) */}
            <div className="mt-4 space-y-2">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Category
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {items.map((item) => {
                  const selected = activeCategory === item.slug;
                  const Icon = FILTER_ICONS[item.slug] || Wrench;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => {
                        applyParams(item.slug, activeSort);
                        setSheetOpen(false);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                        selected
                          ? "border-[#0B0C0E] bg-[#0B0C0E] text-white"
                          : "border-[#E8E8EC] bg-white text-[#3F4450] hover:border-[#D4D7E0] hover:bg-[#FAFAFC]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon
                          size={16}
                          weight={selected ? "fill" : "duotone"}
                          className={selected ? "text-white" : "text-[#6B7280]"}
                        />
                        <span className="truncate">{item.shortLabel}</span>
                      </span>
                      <span
                        className={`font-numbers tabular-nums text-[11.5px] ${
                          selected ? "text-white/75" : "text-[#8C93A3]"
                        }`}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
