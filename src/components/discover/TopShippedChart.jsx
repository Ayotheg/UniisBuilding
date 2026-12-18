"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CaretLeft,
  CaretRight,
  Info,
  PlusSquare,
} from "@phosphor-icons/react";
import SegmentedNav from "@/components/shell/SegmentedNav";
import LogoTile from "@/components/ui/LogoTile";
import UpvoteButton from "@/components/ui/UpvoteButton";
import { useUserProfile } from "@/lib/userProfileStore";

const SORT_ITEMS = [
  { key: "top", label: "Top" },
  { key: "az", label: "A–Z" },
];

const AUTO_ADVANCE_MS = 5500;

function chunkItems(items, size) {
  const groups = [];
  for (let i = 0; i < items.length; i += size) {
    groups.push(items.slice(i, i + size));
  }
  return groups;
}

export default function TopShippedChart({
  products = [],
  categories = [],
  campuses = [],
}) {
  const { profile, hydrated } = useUserProfile();
  const [scopeOverride, setScopeOverride] = useState(null); // null | "all" | "campus"
  const [sort, setSort] = useState("top");

  // Responsive cards-per-slide: 1 card (3 items) mobile, 2 cards (6 items) tablet, 3 cards (9 items) desktop
  const [cardsPerSlide, setCardsPerSlide] = useState(1);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mqReduced.matches);
    const onReducedChange = (e) => setReducedMotion(e.matches);
    mqReduced.addEventListener("change", onReducedChange);

    const updateCardsPerSlide = () => {
      const w = window.innerWidth;
      if (w >= 1024) setCardsPerSlide(3);
      else if (w >= 640) setCardsPerSlide(2);
      else setCardsPerSlide(1);
    };

    updateCardsPerSlide();
    window.addEventListener("resize", updateCardsPerSlide);

    const onVisibility = () => setIsPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mqReduced.removeEventListener("change", onReducedChange);
      window.removeEventListener("resize", updateCardsPerSlide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.slug, c.label])),
    [categories]
  );

  // Resolve user's selected campus metadata (if set)
  const userCampus = useMemo(() => {
    if (!hydrated || !profile?.campusSlug) return null;
    const fromCampuses = campuses.find((c) => c.slug === profile.campusSlug);
    if (fromCampuses) return fromCampuses;
    const sample = products.find((p) => p.campusSlug === profile.campusSlug);
    if (sample) {
      return {
        slug: sample.campusSlug,
        short: sample.campusShort,
        color: sample.campusColor,
      };
    }
    return null;
  }, [hydrated, profile?.campusSlug, campuses, products]);

  const userCampusProducts = useMemo(() => {
    if (!userCampus) return [];
    return products.filter((p) => p.campusSlug === userCampus.slug);
  }, [products, userCampus]);

  const hasEnoughCampusProducts = userCampusProducts.length >= 3;

  const activeScope = useMemo(() => {
    if (!userCampus) return "all";
    if (scopeOverride !== null) {
      if (
        scopeOverride === "campus" &&
        !hasEnoughCampusProducts &&
        userCampusProducts.length > 0
      ) {
        return "all";
      }
      return scopeOverride;
    }
    return hasEnoughCampusProducts ? "campus" : "all";
  }, [
    userCampus,
    scopeOverride,
    hasEnoughCampusProducts,
    userCampusProducts.length,
  ]);

  const showFallbackHint = Boolean(
    userCampus &&
      !hasEnoughCampusProducts &&
      (scopeOverride === null ||
        (scopeOverride === "campus" && userCampusProducts.length > 0))
  );

  const scopeItems = useMemo(() => {
    const base = [{ key: "all", label: "All campuses" }];
    if (userCampus) {
      base.push({ key: "campus", label: userCampus.short });
    }
    return base;
  }, [userCampus]);

  const filteredSorted = useMemo(() => {
    const base =
      activeScope === "campus" && userCampus ? userCampusProducts : products;

    return [...base].sort((a, b) => {
      if (sort === "az") {
        return a.name.localeCompare(b.name);
      }
      return b.upvotes - a.upvotes || a.name.localeCompare(b.name);
    });
  }, [products, userCampusProducts, activeScope, userCampus, sort]);

  const distinctCampusCount = useMemo(
    () => new Set(filteredSorted.map((p) => p.campusSlug)).size,
    [filteredSorted]
  );

  // Build slides: each slide has `cardsPerSlide` 3-row cards (3, 6, or 9 products)
  const itemsPerSlide = cardsPerSlide * 3;
  const slides = useMemo(
    () => chunkItems(filteredSorted.slice(0, 18), itemsPerSlide),
    [filteredSorted, itemsPerSlide]
  );

  const safeSlideIndex = slides.length > 0 ? slideIndex % slides.length : 0;

  // Reset to first slide on filter/sort/breakpoint change
  useEffect(() => {
    setSlideIndex(0);
  }, [activeScope, sort, cardsPerSlide]);

  // Auto-advance with smooth fade across both mobile & desktop
  useEffect(() => {
    if (slides.length <= 1 || isPaused || reducedMotion) return;
    const timer = setTimeout(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [safeSlideIndex, slides.length, isPaused, reducedMotion]);

  const goPrev = () => {
    if (slides.length <= 1) return;
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    if (slides.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const currentItems = slides[safeSlideIndex] || [];
  const currentCards = chunkItems(currentItems, 3);
  const rangeStart = safeSlideIndex * itemsPerSlide + 1;
  const rangeEnd = rangeStart + currentItems.length - 1;

  return (
    <div
      className="space-y-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsPaused(false);
        }
      }}
    >
      {/* Unified, Structured Control Bar */}
      <div className="card-ring flex flex-col gap-2.5 rounded-2xl bg-white p-2.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Scope switcher (if campus set) + Clean Stats Pill */}
        <div className="flex flex-wrap items-center gap-2.5">
          {scopeItems.length > 1 && (
            <SegmentedNav
              items={scopeItems}
              activeKey={activeScope}
              onChange={(key) => setScopeOverride(key)}
              ariaLabel="Filter top shipped scope"
            />
          )}

          <div className="inline-flex items-center gap-2 rounded-xl bg-[#F7F7F8] px-3 py-1.5 font-mono tabular-nums text-[11.5px] text-[#525866]">
            <span>
              <strong className="font-semibold text-[#0B0C0E]">
                {filteredSorted.length}
              </strong>{" "}
              live
            </span>
            <span className="text-[#CBD0DC]" aria-hidden="true">
              ·
            </span>
            <span>
              <strong className="font-semibold text-[#0B0C0E]">
                {distinctCampusCount}
              </strong>{" "}
              {distinctCampusCount === 1 ? "campus" : "campuses"}
            </span>
          </div>
        </div>

        {/* Right: Sort Switcher + Rank Stepper (< #1–3 >) */}
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <SegmentedNav
            items={SORT_ITEMS}
            activeKey={sort}
            onChange={setSort}
            ariaLabel="Sort top shipped products"
          />

          {slides.length > 1 && (
            <div className="flex items-center gap-1 border-l border-[#EFEFF2] pl-2">
              <span className="min-w-[44px] text-center font-mono tabular-nums text-[11px] font-medium text-[#6B7280]">
                #{rangeStart}–{rangeEnd}
              </span>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous ranked products"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#525866] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <CaretLeft size={15} weight="bold" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next ranked products"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#525866] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <CaretRight size={15} weight="bold" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Inline fallback hint when user's campus has < 3 products */}
      {showFallbackHint && userCampus && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#E8E9EF] bg-white px-3.5 py-2 text-[12.5px] text-[#525866]">
          <Info size={15} weight="duotone" className="shrink-0 text-[#1D4ED8]" />
          <span>
            Only{" "}
            <strong className="font-numbers font-semibold text-[#0B0C0E]">
              {userCampusProducts.length}
            </strong>{" "}
            shipped at{" "}
            <strong className="font-semibold text-[#0B0C0E]">
              {userCampus.short}
            </strong>{" "}
            so far, showing all campuses.
          </span>
        </div>
      )}

      {/* Empty State */}
      {slides.length === 0 ? (
        <div className="card-ring rounded-3xl bg-white px-6 py-12 text-center space-y-3">
          <p className="font-title text-[17px] font-bold text-[#0B0C0E]">
            Nothing shipped yet
            {activeScope === "campus" && userCampus
              ? ` at ${userCampus.short}`
              : ""}
            .
          </p>
          <p className="text-[13.5px] text-[#6B7280]">
            Built a tool students use on campus? Put it on the chart.
          </p>
          <div className="pt-1">
            <Link
              href="/campuses"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026]"
            >
              <PlusSquare size={16} weight="regular" />
              <span>Submit a product</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Auto-Fading Ranked Chart Grid (1 col mobile / 2 col tablet / 3 col desktop) */}
          <div
            key={`${activeScope}-${sort}-${safeSlideIndex}`}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4"
          >
            {currentCards.map((group, cardIdx) => (
              <div
                key={`card-${safeSlideIndex}-${cardIdx}`}
                className="card-ring rounded-3xl bg-white p-1.5 divide-y divide-[#F0F1F4]"
              >
                {group.map((product, rowIdx) => {
                  const localIdx = cardIdx * 3 + rowIdx;
                  const rank = safeSlideIndex * itemsPerSlide + localIdx + 1;
                  const isTopThree = rank <= 3;
                  const categoryLabel =
                    categoryMap[product.category] ||
                    product.category.charAt(0).toUpperCase() +
                      product.category.slice(1);

                  return (
                    <div
                      key={product.slug}
                      style={{ animationDelay: `${localIdx * 35}ms` }}
                      className="animate-rise flex min-h-[66px] items-center justify-between gap-2.5 px-2.5 py-2 transition-colors duration-150 first:rounded-t-[20px] last:rounded-b-[20px] hover:bg-[#FAFAFC]"
                    >
                      <Link
                        href={`/campus/${product.campusSlug}`}
                        className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <span
                          className={`w-6 shrink-0 text-center font-numbers tabular-nums ${
                            isTopThree
                              ? "text-[15px] font-bold text-[#0B0C0E]"
                              : "text-[13px] font-semibold text-[#8C93A3]"
                          }`}
                        >
                          {rank}
                        </span>

                        <LogoTile
                          logo={product.logo}
                          name={product.name}
                          category={product.category}
                          darkLogoWell={product.darkLogoWell}
                          size="md"
                          className="!h-11 !w-11 !rounded-[30%]"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-title text-[14.5px] font-bold tracking-[-0.015em] text-[#0B0C0E] transition-colors duration-150 group-hover:text-[#1D4ED8]">
                            {product.name}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-[#6B7280]">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: product.campusColor }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#525866]">
                              {product.campusShort}
                            </span>
                            <span className="text-[#CBD0DC]" aria-hidden="true">
                              ·
                            </span>
                            <span className="truncate">{categoryLabel}</span>
                          </p>
                        </div>
                      </Link>

                      <div className="shrink-0">
                        <UpvoteButton
                          initialCount={product.upvotes}
                          productSlug={product.slug}
                          productName={product.name}
                          compact
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Animated Progress Indicator Pills (both mobile & desktop) */}
          {slides.length > 1 && (
            <div
              className="flex items-center justify-center gap-1.5 pt-0.5"
              role="tablist"
              aria-label="Chart slides"
            >
              {slides.map((_, idx) => {
                const isActive = idx === safeSlideIndex;
                return (
                  <button
                    key={`slide-dot-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show ranks ${idx * itemsPerSlide + 1} to ${Math.min(
                      filteredSorted.length,
                      (idx + 1) * itemsPerSlide
                    )}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      isActive
                        ? "w-7 bg-[#E2E4E9]"
                        : "w-1.5 bg-[#D5D8E0] hover:bg-[#9CA3AF]"
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`fill-${activeScope}-${sort}-${safeSlideIndex}`}
                        className="absolute inset-0 origin-left rounded-full bg-[#0B0C0E]"
                        style={
                          reducedMotion
                            ? undefined
                            : {
                                animation: `story-progress ${AUTO_ADVANCE_MS}ms linear forwards`,
                                animationPlayState: isPaused
                                  ? "paused"
                                  : "running",
                              }
                        }
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
