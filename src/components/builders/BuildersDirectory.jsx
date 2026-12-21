"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Funnel,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import Pill from "@/components/ui/Pill";
import LogoTile from "@/components/ui/LogoTile";

export default function BuildersDirectory({ builders = [], campuses = [] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCampus = searchParams.get("campus");
  const validUrlCampus =
    urlCampus && campuses.some((c) => c.slug === urlCampus) ? urlCampus : "all";

  const [query, setQuery] = useState("");
  const [campusFilter, setCampusFilter] = useState(validUrlCampus);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Keep filter synced whenever ?campus=<slug> changes on client navigation
  useEffect(() => {
    setCampusFilter(validUrlCampus);
  }, [validUrlCampus]);

  const selectCampus = (nextSlug) => {
    setCampusFilter(nextSlug);
    const params = new URLSearchParams(searchParams.toString());
    if (nextSlug === "all") {
      params.delete("campus");
    } else {
      params.set("campus", nextSlug);
    }
    const qs = params.toString();
    router.replace(qs ? `/builders?${qs}` : "/builders", { scroll: false });
  };

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  const countByCampus = useMemo(() => {
    const map = new Map();
    for (const b of builders) {
      if (!b.campusSlug) continue;
      map.set(b.campusSlug, (map.get(b.campusSlug) || 0) + 1);
    }
    return map;
  }, [builders]);

  const activeCampus = useMemo(
    () => campuses.find((c) => c.slug === campusFilter) || null,
    [campuses, campusFilter]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return builders.filter((b) => {
      if (campusFilter !== "all" && b.campusSlug !== campusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (b.name || "").toLowerCase().includes(q) ||
        (b.handle || "").toLowerCase().includes(q) ||
        (b.campusShort || "").toLowerCase().includes(q) ||
        (b.quote || "").toLowerCase().includes(q) ||
        (b.products || []).some((p) => (p.name || "").toLowerCase().includes(q))
      );
    });
  }, [builders, query, campusFilter]);

  return (
    <div className="space-y-6">
      {/* Clean Search + Campus Filter Bar */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="relative min-w-0 flex-1">
            <MagnifyingGlass
              size={16}
              weight="regular"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8C93A3]"
            />
            <input
              type="text"
              placeholder="Search builders, @handle, or product…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="card-ring h-10 w-full min-w-0 rounded-xl bg-white pr-3.5 pl-10 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
            />
          </div>

          {/* Mobile: App-Native Funnel Button opening half-sheet */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="Filter builders by university"
            aria-expanded={sheetOpen}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition-colors sm:hidden cursor-pointer ${
              activeCampus
                ? "bg-[#0B0C0E] text-white"
                : "card-ring bg-white text-[#0B0C0E]"
            }`}
          >
            <Funnel
              size={15}
              weight={activeCampus ? "fill" : "bold"}
            />
            <span>{activeCampus ? activeCampus.short : "Campus"}</span>
          </button>

          {/* Desktop: Existing Clean Select Dropdown */}
          <select
            value={campusFilter}
            onChange={(e) => selectCampus(e.target.value)}
            aria-label="Filter builders by university"
            className="card-ring hidden h-10 w-52 shrink-0 rounded-xl bg-white px-3 text-[13.5px] text-[#0B0C0E] sm:block focus:border-[#0B0C0E] focus:outline-none"
          >
            <option value="all">All campuses ({builders.length})</option>
            {campuses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.short} — {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Mobile Active Filter Chip for 1-tap clear */}
        {activeCampus && (
          <div className="flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => selectCampus("all")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEFF2] px-3 py-1 text-[12px] font-medium text-[#0B0C0E] cursor-pointer"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: activeCampus.color || "#0B0C0E" }}
              />
              <span>{activeCampus.name}</span>
              <X size={12} weight="bold" className="text-[#6B7280]" />
            </button>
          </div>
        )}
      </div>

      {/* Standard Browsable Builders Grid (no rotating carousel) */}
      {filtered.length === 0 ? (
        <div className="card-ring rounded-3xl bg-white px-6 py-12 text-center space-y-1.5">
          <p className="font-title text-[17px] font-bold text-[#0B0C0E]">
            No builders match your search
          </p>
          <p className="text-[13.5px] text-[#6B7280]">
            Try clearing your filter or searching another campus.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((builder) => {
            const products = builder.products || [];
            const totalUpvotes =
              builder.totalUpvotes ??
              products.reduce((s, p) => s + (p.upvotes || 0), 0);

            return (
              <Link
                key={builder.handle}
                href={`/builder/${builder.handle}`}
                className="card-ring group flex flex-col justify-between rounded-3xl bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D5D8E0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        src={builder.avatarUrl}
                        name={builder.name}
                        initials={builder.initials}
                        bg={builder.avatarBg}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h2 className="truncate font-title text-[16.5px] font-bold tracking-[-0.02em] text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                          {builder.name}
                        </h2>
                        <p className="truncate font-mono text-[12px] text-[#8C93A3]">
                          @{builder.handle}
                        </p>
                      </div>
                    </div>

                    <ArrowUpRight
                      size={16}
                      weight="regular"
                      className="shrink-0 text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
                    />
                  </div>

                  {builder.campusShort && (
                    <div>
                      <Pill dotColor={builder.campusColor}>
                        {builder.campusShort}
                      </Pill>
                    </div>
                  )}

                  {builder.quote && (
                    <p className="line-clamp-2 text-[13.5px] leading-relaxed text-[#3F4450]">
                      {builder.quote}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F0F1F4] pt-3.5">
                  <div className="flex items-center gap-2 font-numbers tabular-nums text-[12px] text-[#6B7280]">
                    <span>
                      <strong className="font-semibold text-[#0B0C0E]">
                        {products.length}
                      </strong>{" "}
                      shipped
                    </span>
                    <span className="text-[#D1D5DB]">·</span>
                    <span>
                      <strong className="font-semibold text-[#0B0C0E]">
                        {totalUpvotes}
                      </strong>{" "}
                      upvotes
                    </span>
                  </div>

                  {products.length > 0 && (
                    <div className="flex -space-x-1.5 shrink-0">
                      {products.slice(0, 3).map((prod) => (
                        <LogoTile
                          key={prod.slug}
                          logo={prod.logo}
                          name={prod.name}
                          category={prod.category}
                          darkLogoWell={prod.darkLogoWell}
                          size="sm"
                          className="ring-2 ring-white"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Mobile Slide-Up Campus Filter Sheet (overrides MobileDock) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/30 backdrop-blur-[1.5px] sm:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter builders by campus"
          onClick={() => setSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1.25rem)",
            }}
            className="w-full max-w-lg max-h-[62dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white px-5 pt-3.5 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[#E2E4E9]" />

            <div className="mb-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Funnel size={16} weight="bold" className="text-[#0B0C0E]" />
                <h2 className="font-title text-[17px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                  Filter by Campus
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {activeCampus && (
                  <button
                    type="button"
                    onClick={() => {
                      selectCampus("all");
                      setSheetOpen(false);
                    }}
                    className="rounded-lg px-2 py-1 text-[12px] font-medium text-[#1D4ED8] hover:bg-[#1D4ED8]/10 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close filter"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] cursor-pointer"
                >
                  <X size={17} weight="regular" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  selectCampus("all");
                  setSheetOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  campusFilter === "all"
                    ? "bg-[#0B0C0E] text-white"
                    : "bg-[#FAFAFC] text-[#0B0C0E] hover:bg-[#EFEFF2]"
                }`}
              >
                <span className="text-[14px] font-semibold">All campuses</span>
                <span className="flex items-center gap-2">
                  <span
                    className={`font-numbers tabular-nums text-[12.5px] ${
                      campusFilter === "all" ? "text-white/75" : "text-[#6B7280]"
                    }`}
                  >
                    {builders.length}
                  </span>
                  {campusFilter === "all" && <Check size={15} weight="bold" />}
                </span>
              </button>

              {campuses.map((c) => {
                const isSelected = campusFilter === c.slug;
                const count = countByCampus.get(c.slug) || 0;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => {
                      selectCampus(c.slug);
                      setSheetOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#0B0C0E] text-white"
                        : "bg-[#FAFAFC] text-[#0B0C0E] hover:bg-[#EFEFF2]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: c.color || "#0B0C0E" }}
                      />
                      <div className="min-w-0">
                        <p className="font-title text-[14px] font-bold leading-tight">
                          {c.short}
                        </p>
                        <p
                          className={`truncate text-[12px] ${
                            isSelected ? "text-white/70" : "text-[#6B7280]"
                          }`}
                        >
                          {c.name}
                        </p>
                      </div>
                    </div>

                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={`font-numbers tabular-nums text-[12.5px] ${
                          isSelected ? "text-white/75" : "text-[#6B7280]"
                        }`}
                      >
                        {count}
                      </span>
                      {isSelected && <Check size={15} weight="bold" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
