"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MagnifyingGlass } from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import Pill from "@/components/ui/Pill";
import LogoTile from "@/components/ui/LogoTile";

export default function BuildersDirectory({ builders = [], campuses = [] }) {
  const [query, setQuery] = useState("");
  const [campusFilter, setCampusFilter] = useState("all");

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
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <MagnifyingGlass
            size={16}
            weight="regular"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8C93A3]"
          />
          <input
            type="text"
            placeholder="Search builders by name, @username, or product…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="card-ring h-10 w-full min-w-0 rounded-xl bg-white pr-3.5 pl-10 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
          />
        </div>

        <select
          value={campusFilter}
          onChange={(e) => setCampusFilter(e.target.value)}
          aria-label="Filter builders by university"
          className="card-ring h-10 w-full min-w-0 max-w-full rounded-xl bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] sm:w-52 focus:border-[#0B0C0E] focus:outline-none"
        >
          <option value="all">All campuses ({builders.length})</option>
          {campuses.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.short} — {c.name}
            </option>
          ))}
        </select>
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
    </div>
  );
}
