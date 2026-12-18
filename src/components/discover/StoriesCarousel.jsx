"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CaretLeft,
  CaretRight,
  ArrowUpRight,
  PencilSimpleLine,
} from "@phosphor-icons/react";
import LogoTile from "@/components/ui/LogoTile";
import UpvoteButton from "@/components/ui/UpvoteButton";
import Pill from "@/components/ui/Pill";
import StoryViewCounter from "@/components/stories/StoryViewCounter";
import { useUserProfile } from "@/lib/userProfileStore";

const STORY_DURATION_MS = 5000;

export default function StoriesCarousel({ stories = [] }) {
  const { profile } = useUserProfile();
  const canEditStories =
    profile?.role === "editor" || profile?.role === "admin";
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  const total = stories.length;
  const active = stories[index] || stories[0];

  useEffect(() => {
    if (total <= 1 || paused) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const timer = setTimeout(() => {
      setIndex((prev) => (prev + 1) % total);
    }, STORY_DURATION_MS);

    return () => clearTimeout(timer);
  }, [index, paused, total]);

  if (!active) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setIndex((prev) => (prev + 1) % total);

  const onTouchStart = (e) => {
    setPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const onTouchEnd = (e) => {
    setPaused(false);
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (delta > 40) goPrev();
    else if (delta < -40) goNext();
  };

  const featuredProduct = active.product;

  return (
    <section aria-label="Top builder stories" className="space-y-3">
      {/* Header Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-medium text-[#6B7280]">
            Top stories · Builders featured
          </p>
          <Link
            href="/stories"
            className="text-[12.5px] font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
          >
            All
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          {canEditStories && (
            <Link
              href="/admin/stories"
              className="mr-1 inline-flex h-7 items-center gap-1 rounded-lg bg-[#0B0C0E] px-2.5 text-[11.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026]"
            >
              <PencilSimpleLine size={13} weight="bold" />
              <span>Write</span>
            </Link>
          )}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous story"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6B7280] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <CaretLeft size={15} weight="regular" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next story"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6B7280] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <CaretRight size={15} weight="regular" />
          </button>
        </div>
      </div>

      {/* Mobile: single compact horizontal card | Desktop (lg+): split row (Story ~60% + Featured Product ~40%) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Compact Dark Story Spotlight Card */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="relative flex h-[156px] sm:h-[168px] flex-col justify-between overflow-hidden rounded-2xl bg-[#111214] p-4 sm:p-5 text-white lg:col-span-7"
        >
          {/* Faint campus glyph watermark in background */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none font-glyph font-extrabold leading-none tracking-[-0.04em] text-white/[0.05] absolute left-3 bottom-1 text-[88px] sm:text-[108px]"
          >
            {active.campusShort}
          </span>

          {/* Segmented 5s auto-progress bars */}
          <div
            className="relative z-10 flex gap-1.5"
            role="tablist"
            aria-label="Story progress"
          >
            {stories.map((story, idx) => {
              const isPast = idx < index;
              const isCurrent = idx === index;
              return (
                <button
                  key={story.slug}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Story ${idx + 1}: ${story.author}`}
                  onClick={() => setIndex(idx)}
                  className="relative h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  {isPast && (
                    <span className="absolute inset-0 rounded-full bg-white" />
                  )}
                  {isCurrent && (
                    <span
                      key={`${story.slug}-${index}`}
                      className="absolute inset-0 origin-left rounded-full bg-white"
                      style={{
                        animation: `story-progress ${STORY_DURATION_MS}ms linear forwards`,
                        animationPlayState: paused ? "paused" : "running",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Horizontal split: Quote left + Portrait tucked flush on right (both mobile & desktop) */}
          <div className="relative z-10 mt-3 flex flex-1 items-end justify-between gap-3">
            <div className="flex h-full min-w-0 flex-1 flex-col justify-between pr-1">
              <Link
                href={`/stories/${active.slug}`}
                className="group/quote block focus:outline-none focus-visible:underline"
              >
                <blockquote className="line-clamp-3 font-title text-[16px] sm:text-[19px] font-bold leading-[1.22] tracking-[-0.02em] text-white group-hover/quote:text-white/90 transition-colors duration-150">
                  “{active.quote}”
                </blockquote>
              </Link>

              <div className="flex items-center gap-1.5 text-[12px] text-white/60">
                <span className="font-medium text-white/95">
                  {active.author}
                </span>
                <span aria-hidden="true">·</span>
                <Link
                  href={`/campus/${active.campusSlug}`}
                  className="hover:text-white transition-colors duration-150"
                >
                  {active.campusShort}
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  href={`/stories/${active.slug}`}
                  className="font-mono text-[11px] text-white/65 hover:text-white underline decoration-white/25 underline-offset-4"
                >
                  {active.readTime}
                </Link>
                <span aria-hidden="true">·</span>
                <StoryViewCounter
                  slug={active.slug}
                  initialViews={active.views ?? 0}
                  tone="dark-card"
                />
              </div>
            </div>

            {/* Right Portrait Card tucked flush to bottom-right */}
            <div
              className="relative -mb-4 -mr-1 sm:-mb-5 flex h-[112px] w-[96px] sm:h-[124px] sm:w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-t-2xl ring-1 ring-white/15"
              style={{ backgroundColor: active.portraitBg }}
            >
              <span className="font-title text-[30px] sm:text-[34px] font-bold tracking-[-0.03em] text-white/90 select-none">
                {active.initials}
              </span>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#111214]/85 to-transparent"
              />
            </div>
          </div>
        </div>

        {/* Desktop-only Featured Product Card synced to the active story */}
        {featuredProduct && (
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="card-ring hidden lg:col-span-5 lg:flex lg:h-[168px] flex-col justify-between rounded-2xl bg-white p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <LogoTile
                  logo={featuredProduct.logo}
                  name={featuredProduct.name}
                  category={featuredProduct.category}
                  darkLogoWell={featuredProduct.darkLogoWell}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8C93A3]">
                      Featured product
                    </span>
                  </div>
                  <Link
                    href={`/campus/${featuredProduct.campusSlug}`}
                    className="block truncate font-title text-[17px] font-bold tracking-[-0.02em] text-[#0B0C0E] hover:text-[#1D4ED8] transition-colors duration-150"
                  >
                    {featuredProduct.name}
                  </Link>
                </div>
              </div>

              <UpvoteButton
                key={featuredProduct.slug}
                initialCount={featuredProduct.upvotes}
                productSlug={featuredProduct.slug}
                productName={featuredProduct.name}
                compact
              />
            </div>

            <p className="line-clamp-2 text-[13.5px] leading-snug text-[#3F4450]">
              {featuredProduct.tagline}
            </p>

            <div className="flex items-center justify-between pt-0.5">
              <Pill dotColor={featuredProduct.campusColor}>
                {featuredProduct.campusShort} ·{" "}
                {featuredProduct.category.charAt(0).toUpperCase() +
                  featuredProduct.category.slice(1)}
              </Pill>

              <Link
                href={`/campus/${featuredProduct.campusSlug}`}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1D4ED8] hover:text-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
              >
                <span>Explore {featuredProduct.campusShort}</span>
                <ArrowUpRight size={14} weight="regular" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
