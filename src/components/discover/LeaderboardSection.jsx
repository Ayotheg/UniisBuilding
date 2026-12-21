"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import SectionHeader from "@/components/ui/SectionHeader";
import SegmentedNav from "@/components/shell/SegmentedNav";
import LeaderboardPodium from "@/components/discover/LeaderboardPodium";
import LeaderboardTable from "@/components/discover/LeaderboardTable";

const METRIC_TABS = [
  { key: "products", label: "Products" },
  { key: "upvotes", label: "Upvotes" },
];

export default function LeaderboardSection({
  campuses = [],
  limit = null,
  searchable = false,
}) {
  const [metric, setMetric] = useState("products");
  const [query, setQuery] = useState("");

  const ranked = useMemo(() => {
    return [...campuses]
      .sort((a, b) => {
        if (metric === "upvotes") {
          return (
            b.totalUpvotes - a.totalUpvotes ||
            b.productCount - a.productCount ||
            (a.slug || "").localeCompare(b.slug || "")
          );
        }
        return (
          b.productCount - a.productCount ||
          b.totalUpvotes - a.totalUpvotes ||
          (a.slug || "").localeCompare(b.slug || "")
        );
      })
      .map((campus, idx) => ({ ...campus, displayRank: idx + 1 }));
  }, [campuses, metric]);

  const trimmedQuery = searchable ? query.trim().toLowerCase() : "";
  const isSearching = Boolean(trimmedQuery);

  const visible = useMemo(() => {
    if (isSearching) {
      return ranked.filter(
        (c) =>
          (c.short || "").toLowerCase().includes(trimmedQuery) ||
          (c.name || "").toLowerCase().includes(trimmedQuery) ||
          (c.state || "").toLowerCase().includes(trimmedQuery) ||
          (c.city || "").toLowerCase().includes(trimmedQuery)
      );
    }
    return limit ? ranked.slice(0, limit) : ranked;
  }, [ranked, isSearching, trimmedQuery, limit]);

  const topThree = isSearching ? [] : visible.slice(0, 3);
  const rest = isSearching ? visible : visible.slice(3);

  return (
    <section id="leaderboard" className="scroll-mt-20 space-y-6">
      <SectionHeader
        title="Campus leaderboard"
        subtitle={
          metric === "upvotes"
            ? "Universities ranked by total peer upvotes earned"
            : "Universities ranked by live student products shipped"
        }
        rightSlot={
          <SegmentedNav
            items={METRIC_TABS}
            activeKey={metric}
            onChange={setMetric}
            ariaLabel="Sort leaderboard by"
          />
        }
      />

      {searchable && (
        <div className="relative max-w-md">
          <MagnifyingGlass
            size={16}
            weight="regular"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8C93A3]"
          />
          <input
            type="text"
            placeholder="Search university to check its rank…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="card-ring h-10 w-full rounded-xl bg-white pr-3.5 pl-10 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
          />
        </div>
      )}

      {topThree.length > 0 && (
        <LeaderboardPodium campuses={topThree} metric={metric} />
      )}

      <LeaderboardTable
        campuses={rest}
        metric={metric}
        startRank={4}
        showFullLeaderboardLink={Boolean(limit)}
        totalCampuses={campuses.length}
      />
    </section>
  );
}
