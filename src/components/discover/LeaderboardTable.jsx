import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";

export default function LeaderboardTable({
  campuses = [],
  metric,
  startRank = 4,
  showFullLeaderboardLink = false,
  totalCampuses = 0,
}) {
  return (
    <div className="card-ring overflow-hidden rounded-2xl bg-white">
      <div className="divide-y divide-[#F0F1F4]">
        {campuses.length === 0 && !showFullLeaderboardLink && (
          <div className="px-5 py-8 text-center text-[13.5px] text-[#6B7280]">
            No universities match your search.
          </div>
        )}

        {campuses.map((campus, idx) => {
          const rank = campus.displayRank ?? startRank + idx;
          const value =
            metric === "upvotes" ? campus.totalUpvotes : campus.productCount;
          const trend = campus.trend || "flat";

          return (
            <Link
              key={campus.slug}
              href={`/campus/${campus.slug}`}
              className="group flex h-16 items-center justify-between gap-4 px-4 sm:px-5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
            >
              <div className="flex min-w-0 items-center gap-4">
                <span className="w-6 shrink-0 font-mono tabular-nums text-[12px] text-[#8C93A3]">
                  {String(rank).padStart(2, "0")}
                </span>

                <div className="flex min-w-0 items-baseline gap-2.5">
                  <span className="shrink-0 font-glyph text-[16px] font-extrabold tracking-[-0.02em] text-[#0B0C0E]">
                    {campus.short}
                  </span>
                  <span className="truncate text-[13.5px] text-[#6B7280]">
                    {campus.name}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-numbers tabular-nums text-[14px] font-semibold text-[#0B0C0E]">
                  <span
                    className={`text-[10px] ${
                      trend === "up"
                        ? "text-[#059669]"
                        : trend === "down"
                          ? "text-[#C83E4D]"
                          : "text-[#9CA3AF]"
                    }`}
                    aria-hidden="true"
                  >
                    {trend === "up" ? "▲" : trend === "down" ? "▼" : "—"}
                  </span>
                  <span>{value}</span>
                </span>
                <ArrowUpRight
                  size={16}
                  weight="regular"
                  className="text-[#9CA3AF] transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
                />
              </div>
            </Link>
          );
        })}

        {/* On /discover preview: link to full standalone /leaderboard page */}
        {showFullLeaderboardLink && (
          <Link
            href="/leaderboard"
            className="group flex h-14 items-center justify-between gap-4 bg-[#FAFAFC]/80 px-4 sm:px-5 text-[13.5px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#F4F5F8] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <span>
              View full leaderboard
              {totalCampuses > 0 && (
                <span className="ml-1.5 font-numbers tabular-nums text-[#6B7280]">
                  ({totalCampuses} campuses)
                </span>
              )}
            </span>
            <ArrowUpRight
              size={15}
              weight="regular"
              className="text-[#6B7280] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
            />
          </Link>
        )}

        {/* Final dashed CTA row */}
        <Link
          href="/campuses/claim"
          className="group flex h-16 items-center justify-between gap-4 border-t border-dashed border-[#E2E4E9] bg-[#FAFAFC]/60 px-4 sm:px-5 text-[14px] font-medium text-[#3F4450] transition-colors duration-150 hover:bg-[#FAFAFC] hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
        >
          <span>Put your campus on the map</span>
          <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
            <span>Add school</span>
            <ArrowUpRight
              size={16}
              weight="regular"
              className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </span>
        </Link>
      </div>
    </div>
  );
}
