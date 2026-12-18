"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import Pill from "@/components/ui/Pill";
import LogoTile from "@/components/ui/LogoTile";
import UpvoteButton from "@/components/ui/UpvoteButton";
import { useUserProfile } from "@/lib/userProfileStore";

export default function BuildersSpotlight({ builders = [] }) {
  const { profile, hydrated } = useUserProfile();

  const [selectedHandle, setSelectedHandle] = useState(null);
  const [manualStopped, setManualStopped] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const [isDocHidden, setIsDocHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  const railRef = useRef(null);
  const itemRefs = useRef({});
  const hasMountedSelectionRef = useRef(false);

  // Smart ordering: bring builders from the user's selected campus to the front
  const orderedBuilders = useMemo(() => {
    if (!hydrated || !profile?.campusSlug) return builders;
    const myCampus = [];
    const others = [];
    for (const b of builders) {
      if (b.campusSlug === profile.campusSlug) {
        myCampus.push(b);
      } else {
        others.push(b);
      }
    }
    return [...myCampus, ...others];
  }, [builders, hydrated, profile?.campusSlug]);

  // Subscribe to prefers-reduced-motion & document visibility
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMqChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMqChange);

    const onVisibility = () => setIsDocHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mq.removeEventListener("change", onMqChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Keep selectedHandle aligned with the first builder when campus ordering hydrates
  useEffect(() => {
    if (orderedBuilders.length === 0) return;
    if (!manualStopped) {
      setSelectedHandle(orderedBuilders[0].handle);
      setCycleKey((k) => k + 1);
    } else if (
      selectedHandle &&
      !orderedBuilders.some((b) => b.handle === selectedHandle)
    ) {
      setSelectedHandle(orderedBuilders[0].handle);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderedBuilders]);

  const selectedIndex = useMemo(() => {
    if (orderedBuilders.length === 0) return -1;
    const idx = orderedBuilders.findIndex((b) => b.handle === selectedHandle);
    return idx >= 0 ? idx : 0;
  }, [orderedBuilders, selectedHandle]);

  const selected =
    selectedIndex >= 0 ? orderedBuilders[selectedIndex] : null;

  // Scroll only the horizontal rail container (never scrolls the window vertically!)
  useEffect(() => {
    if (!selected) return;
    if (!hasMountedSelectionRef.current) {
      hasMountedSelectionRef.current = true;
      return;
    }
    const rail = railRef.current;
    const itemEl = itemRefs.current[selected.handle];
    if (!rail || !itemEl) return;

    const pad = 16;
    const itemLeft = itemEl.offsetLeft - rail.offsetLeft;
    const itemRight = itemLeft + itemEl.offsetWidth;
    const viewLeft = rail.scrollLeft;
    const viewRight = viewLeft + rail.clientWidth;

    if (itemLeft < viewLeft + pad) {
      rail.scrollTo({
        left: Math.max(0, itemLeft - pad),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    } else if (itemRight > viewRight - pad) {
      rail.scrollTo({
        left: itemRight - rail.clientWidth + pad,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  }, [selected, reducedMotion]);

  const autoPlayEnabled =
    !manualStopped && !reducedMotion && orderedBuilders.length > 1;
  const isPaused = isHovered || isFocusedWithin || isDocHidden;

  const advanceToNext = useCallback(() => {
    if (!autoPlayEnabled || orderedBuilders.length <= 1) return;
    const nextIdx = (selectedIndex + 1) % orderedBuilders.length;
    setSelectedHandle(orderedBuilders[nextIdx].handle);
    setCycleKey((k) => k + 1);
  }, [autoPlayEnabled, orderedBuilders, selectedIndex]);

  const handleManualSelect = (handle) => {
    setManualStopped(true);
    setSelectedHandle(handle);
  };

  // Empty state (matches CampusEcosystem "Be the first featured builder")
  if (orderedBuilders.length === 0 || !selected) {
    return (
      <div className="card-ring flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-12 text-center">
        <Avatar initials="UB" bg="#0B0C0E" size="lg" className="opacity-90" />
        <p className="mt-3.5 font-title text-[17px] font-bold text-[#0B0C0E]">
          Be the first featured builder
        </p>
        <p className="mt-1 max-w-xs text-[13.5px] text-[#6B7280]">
          Submit a live campus product to claim your builder spotlight here.
        </p>
        <Link
          href="/submit"
          className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026]"
        >
          <Plus size={15} weight="bold" />
          <span>Submit a product</span>
        </Link>
      </div>
    );
  }

  const resolveBuilderAvatar = (builder) =>
    builder.avatarUrl ||
    (hydrated && profile?.handle === builder.handle
      ? profile.avatarUrl
      : null);

  const isFromUsersCampus = Boolean(
    hydrated &&
      profile?.campusSlug &&
      selected.campusSlug === profile.campusSlug
  );
  const shippedProducts = selected.products || [];
  const shippedCount = shippedProducts.length;
  const totalUpvotes = shippedProducts.reduce(
    (sum, p) => sum + (p.upvotes || 0),
    0
  );

  return (
    <div
      className="space-y-4"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocusedWithin(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsFocusedWithin(false);
        }
      }}
    >
      {/* Stories-Style Horizontal Avatar Ring Rail */}
      <div
        ref={railRef}
        role="tablist"
        aria-label="Featured campus builders"
        className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:justify-start lg:px-0"
      >
        {orderedBuilders.map((builder) => {
          const isSelected = builder.handle === selected.handle;
          const firstName = builder.name.split(" ")[0];
          const builderPhoto = resolveBuilderAvatar(builder);

          return (
            <button
              key={builder.handle}
              ref={(el) => {
                itemRefs.current[builder.handle] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-pressed={isSelected}
              aria-label={`${builder.name}, ${builder.campusShort}`}
              onClick={() => handleManualSelect(builder.handle)}
              style={{ "--campus-ring": builder.campusColor || "#0B0C0E" }}
              className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
            >
              {/* 64x64 Avatar Ring Wrapper */}
              <span
                key={
                  isSelected && autoPlayEnabled
                    ? `ring-${builder.handle}-${cycleKey}`
                    : `ring-static-${builder.handle}`
                }
                data-paused={isPaused ? "true" : "false"}
                onAnimationEnd={(e) => {
                  if (isSelected && e.animationName === "ring-progress") {
                    advanceToNext();
                  }
                }}
                className={`relative flex h-[64px] w-[64px] items-center justify-center rounded-full p-[2.5px] transition-colors duration-150 group-focus-visible:ring-2 group-focus-visible:ring-[#1D4ED8] group-focus-visible:ring-offset-2 ${
                  isSelected
                    ? autoPlayEnabled
                      ? "ring-progress"
                      : "bg-[#0B0C0E]"
                    : "bg-[#E8E8EC] group-hover:bg-[var(--campus-ring)]"
                }`}
              >
                <span className="flex h-full w-full items-center justify-center rounded-full bg-white p-[2px]">
                  <Avatar
                    src={builderPhoto}
                    name={builder.name}
                    initials={builder.initials}
                    bg={builder.avatarBg}
                    size="lg"
                    className="!h-full !w-full"
                  />
                </span>

                {/* Campus Color Indicator Dot */}
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 h-3 w-3 rounded-full ring-2 ring-white"
                  style={{ backgroundColor: builder.campusColor || "#0B0C0E" }}
                />
              </span>

              <span
                className={`w-full truncate text-center text-[11.5px] transition-colors duration-150 ${
                  isSelected
                    ? "font-semibold text-[#0B0C0E]"
                    : "font-medium text-[#6B7280] group-hover:text-[#0B0C0E]"
                }`}
              >
                {firstName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Master-Detail Builder Spotlight Card */}
      <div
        key={selected.handle}
        className="card-ring animate-rise rounded-3xl bg-white p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
          {/* Left Column: Builder Identity, Quote & Live Stats */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              {/* Identity Header */}
              <div className="flex items-start gap-3.5">
                <Avatar
                  src={resolveBuilderAvatar(selected)}
                  name={selected.name}
                  initials={selected.initials}
                  bg={selected.avatarBg}
                  size="lg"
                />

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/builder/${selected.handle}`}
                      className="truncate font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E] hover:text-[#1D4ED8] transition-colors duration-150"
                    >
                      {selected.name}
                    </Link>
                    {isFromUsersCampus && (
                      <span className="inline-flex items-center rounded-full bg-[#1D4ED8]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                        Your campus
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Pill dotColor={selected.campusColor}>
                      {selected.campusShort}
                    </Pill>
                    <span className="font-mono text-[12px] text-[#8C93A3]">
                      @{selected.handle}
                    </span>
                  </div>
                </div>
              </div>

              {/* Builder Quote */}
              {selected.quote && (
                <p className="line-clamp-3 text-[15px] leading-relaxed text-[#3F4450]">
                  “{selected.quote}”
                </p>
              )}
            </div>

            {/* Computed Stat Chips + Footer Links */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F1F4] pt-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-xl bg-[#F4F5F8] px-2.5 py-1 text-[12px] text-[#525866]">
                  <strong className="font-numbers tabular-nums font-bold text-[#0B0C0E]">
                    {shippedCount}
                  </strong>
                  <span>shipped</span>
                </span>

                <span className="inline-flex items-center gap-1 rounded-xl bg-[#F4F5F8] px-2.5 py-1 text-[12px] text-[#525866]">
                  <strong className="font-numbers tabular-nums font-bold text-[#0B0C0E]">
                    {totalUpvotes}
                  </strong>
                  <span>{totalUpvotes === 1 ? "upvote" : "upvotes"}</span>
                </span>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/campuses"
                  className="text-[13px] font-medium text-[#525866] transition-colors duration-150 hover:text-[#0B0C0E]"
                >
                  All builders
                </Link>

                <Link
                  href={`/builder/${selected.handle}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-3.5 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <span>View profile</span>
                  <ArrowUpRight size={14} weight="bold" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Recessed "Shipped" Sleeve with Live Upvoting */}
          <div className="md:col-span-5 flex flex-col rounded-2xl bg-[#F4F5F8] p-1.5">
            <div className="flex items-center justify-between px-3 pt-1.5 pb-2">
              <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Shipped
              </span>
              <span className="font-mono tabular-nums text-[10.5px] text-[#8C93A3]">
                {Math.min(3, shippedCount)} of {shippedCount}
              </span>
            </div>

            {shippedProducts.length > 0 ? (
              <div className="flex-1 divide-y divide-[#F0F1F4] overflow-hidden rounded-[14px] border border-[#E8E9EF] bg-white">
                {shippedProducts.slice(0, 3).map((prod) => (
                  <div
                    key={prod.slug}
                    className="flex items-center justify-between gap-2.5 px-3 py-2.5 transition-colors duration-150 hover:bg-[#FAFAFC]"
                  >
                    <Link
                      href={`/product/${prod.slug}`}
                      className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    >
                      <LogoTile
                        logo={prod.logo}
                        name={prod.name}
                        category={prod.category}
                        darkLogoWell={prod.darkLogoWell}
                        size="sm"
                      />
                      <span className="truncate text-[13.5px] font-semibold text-[#0B0C0E] transition-colors duration-150 group-hover:text-[#1D4ED8]">
                        {prod.name}
                      </span>
                    </Link>

                    <div className="shrink-0">
                      <UpvoteButton
                        initialCount={prod.upvotes}
                        productSlug={prod.slug}
                        productName={prod.name}
                        compact
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center rounded-[14px] border border-dashed border-[#DDE0E8] bg-white px-4 py-6 text-center text-[12.5px] text-[#8C93A3]">
                Built {selected.featuredProduct || "campus tools"}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
