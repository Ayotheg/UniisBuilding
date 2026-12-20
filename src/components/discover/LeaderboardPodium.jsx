import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";

export default function LeaderboardPodium({ campuses, metric }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-1 snap-x snap-mandatory sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
      {campuses.map((campus, idx) => {
        const rank = idx + 1;
        const isLeader = rank === 1;
        const value =
          metric === "upvotes" ? campus.totalUpvotes : campus.productCount;
        const unit = metric === "upvotes" ? "upvotes" : "products";
        const trend = campus.trend || "flat";

        return (
          <Link
            key={campus.slug}
            href={`/campus/${campus.slug}`}
            className={`group relative flex min-w-[260px] snap-start flex-col justify-between overflow-hidden rounded-2xl p-5 transition-all duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] sm:min-w-0 ${
              isLeader
                ? "bg-[#111214] text-white shadow-sm"
                : "card-ring bg-white text-[#0B0C0E] hover:border-[#D5D8E0]"
            }`}
          >
            {/* Big rank numeral in corner */}
            <span
              aria-hidden="true"
              className={`pointer-events-none select-none font-glyph text-[64px] font-light leading-none tracking-[-0.05em] absolute top-3 right-4 ${
                isLeader ? "text-white/[0.10]" : "text-[#E8E8EC]"
              }`}
            >
              {String(rank).padStart(2, "0")}
            </span>

            {/* Top: Campus abbreviation + full name */}
            <div className="relative z-10 pr-14 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: campus.color }}
                  aria-hidden="true"
                />
                <span className="font-glyph text-[24px] font-extrabold tracking-[-0.03em] leading-none">
                  {campus.short}
                </span>
              </div>
              <p
                className={`truncate text-[13px] ${
                  isLeader ? "text-white/65" : "text-[#6B7280]"
                }`}
              >
                {campus.name}
              </p>
            </div>

            {/* Bottom: Metric + trend chip + arrow */}
            <div className="relative z-10 mt-7 flex items-end justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-numbers tabular-nums text-[22px] font-bold leading-none">
                  {value}
                </span>
                <span
                  className={`text-[13px] ${
                    isLeader ? "text-white/60" : "text-[#6B7280]"
                  }`}
                >
                  {unit}
                </span>
                <span
                  title={
                    trend === "up"
                      ? "Moved up this week"
                      : trend === "down"
                        ? "Moved down this week"
                        : "Unchanged this week"
                  }
                  className={`inline-flex items-center rounded-full px-1.5 py-0.5 font-numbers text-[11px] font-semibold ${
                    trend === "up"
                      ? isLeader
                        ? "bg-[#059669]/20 text-[#34D399]"
                        : "bg-[#059669]/10 text-[#059669]"
                      : trend === "down"
                        ? isLeader
                          ? "bg-[#C83E4D]/20 text-[#FDA4AF]"
                          : "bg-[#C83E4D]/10 text-[#C83E4D]"
                        : isLeader
                          ? "bg-white/10 text-white/55"
                          : "bg-[#EFEFF2] text-[#8C93A3]"
                  }`}
                >
                  {trend === "up" ? "▲" : trend === "down" ? "▼" : "—"}
                </span>
              </div>

              <ArrowUpRight
                size={18}
                weight="regular"
                className={`transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                  isLeader ? "text-white/60 group-hover:text-white" : "text-[#8C93A3] group-hover:text-[#0B0C0E]"
                }`}
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
