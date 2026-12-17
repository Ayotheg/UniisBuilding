"use client";

import { useMemo, useState } from "react";
import SectionHeader from "@/components/ui/SectionHeader";
import SegmentedNav from "@/components/shell/SegmentedNav";
import LeaderboardPodium from "@/components/discover/LeaderboardPodium";
import LeaderboardTable from "@/components/discover/LeaderboardTable";

const METRIC_TABS = [
  { key: "products", label: "Products" },
  { key: "upvotes", label: "Upvotes" },
];

export default function LeaderboardSection({ campuses }) {
  const [metric, setMetric] = useState("products");

  const sorted = useMemo(() => {
    return [...campuses].sort((a, b) => {
      if (metric === "upvotes") {
        return b.totalUpvotes - a.totalUpvotes || b.productCount - a.productCount;
      }
      return b.productCount - a.productCount || b.totalUpvotes - a.totalUpvotes;
    });
  }, [campuses, metric]);

  const topThree = sorted.slice(0, 3);
  const rest = sorted.slice(3);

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

      <LeaderboardPodium campuses={topThree} metric={metric} />
      <LeaderboardTable campuses={rest} metric={metric} startRank={4} />
    </section>
  );
}
