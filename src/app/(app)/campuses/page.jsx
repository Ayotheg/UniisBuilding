import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";
import { getLeaderboard } from "@/lib/queries";
import SectionHeader from "@/components/ui/SectionHeader";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Campuses",
  description:
    "Browse universities and discover live software, tools, and startups built by students on each campus.",
};

export default async function CampusesPage() {
  const campuses = await getLeaderboard("products");

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 md:space-y-8 md:py-10 lg:px-8">
      <BackButton fallbackHref="/discover" label="Back" />

      <SectionHeader
        title="Campuses"
        subtitle="Every university has its own directory of live student-built products"
        actionLabel="Put your campus on the map"
        actionHref="/submit?newCampus=1"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {campuses.map((campus, idx) => (
          <Link
            key={campus.slug}
            href={`/campus/${campus.slug}`}
            className="card-ring group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D5D8E0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            {/* Static Syne alternate glyph watermark */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-glyph-alt text-[54px] font-extrabold leading-none tracking-[-0.04em] text-[#0B0C0E]/[0.05] absolute -right-2 -bottom-2"
            >
              {campus.short}
            </span>

            <div className="relative z-10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: campus.color }}
                    aria-hidden="true"
                  />
                  <span className="font-glyph text-[22px] font-extrabold tracking-[-0.03em] text-[#0B0C0E]">
                    {campus.short}
                  </span>
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8C93A3]">
                  #{idx + 1}
                </span>
              </div>

              <h2 className="font-title text-[16px] font-bold leading-snug text-[#0B0C0E]">
                {campus.name}
              </h2>
              <p className="text-[13px] text-[#6B7280]">
                {campus.city}, {campus.state}
              </p>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between border-t border-[#F0F1F4] pt-3.5 text-[13px]">
              <div className="flex items-center gap-3 font-numbers tabular-nums">
                <span className="font-semibold text-[#0B0C0E]">
                  {campus.productCount}{" "}
                  <span className="font-sans font-normal text-[#6B7280]">
                    products
                  </span>
                </span>
                <span className="text-[#D1D5DB]">·</span>
                <span className="font-semibold text-[#0B0C0E]">
                  {campus.totalUpvotes}{" "}
                  <span className="font-sans font-normal text-[#6B7280]">
                    upvotes
                  </span>
                </span>
              </div>

              <ArrowUpRight
                size={16}
                weight="regular"
                className="text-[#9CA3AF] transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
              />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
