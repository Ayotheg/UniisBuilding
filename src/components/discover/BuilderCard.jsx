import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";
import Avatar from "@/components/ui/Avatar";
import Pill from "@/components/ui/Pill";
import LogoTile from "@/components/ui/LogoTile";

export default function BuilderCard({ builder }) {
  return (
    <Link
      href={`/campus/${builder.campusSlug}`}
      className="card-ring group flex min-w-[280px] snap-start flex-col justify-between rounded-2xl bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#E2E4E9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] sm:min-w-0"
    >
      <div>
        {/* Top row: Avatar + open arrow */}
        <div className="flex items-start justify-between">
          <Avatar
            src={builder.avatarUrl}
            name={builder.name}
            initials={builder.initials}
            bg={builder.avatarBg}
            size="lg"
          />
          <ArrowUpRight
            size={18}
            weight="regular"
            className="text-[#9CA3AF] transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
          />
        </div>

        {/* Name + Campus pill + handle */}
        <div className="mt-4 space-y-1.5">
          <h3 className="font-title text-[17px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
            {builder.name}
          </h3>
          <div className="flex items-center gap-2 text-[13px] text-[#6B7280]">
            <Pill dotColor={builder.campusColor}>{builder.campusShort}</Pill>
            <span className="font-mono text-[12px] text-[#8C93A3]">
              @{builder.handle}
            </span>
          </div>
        </div>

        {/* Quote (2-line clamp) */}
        <p className="mt-3.5 line-clamp-2 text-[14px] leading-relaxed text-[#3F4450]">
          “{builder.quote}”
        </p>
      </div>

      {/* Footer row above divider: Built X + overlapping logo tiles */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F0F1F4] pt-3.5">
        <p className="truncate text-[13px] text-[#6B7280]">
          Built{" "}
          <span className="font-semibold text-[#0B0C0E]">
            {builder.featuredProduct}
          </span>
          {builder.moreCount > 0 && (
            <span className="text-[#8C93A3]"> +{builder.moreCount} more</span>
          )}
        </p>

        <div className="flex -space-x-1.5 shrink-0">
          {builder.products.slice(0, 3).map((product) => (
            <LogoTile
              key={product.slug}
              logo={product.logo}
              name={product.name}
              category={product.category}
              darkLogoWell={product.darkLogoWell}
              size="sm"
              className="ring-2 ring-white"
            />
          ))}
        </div>
      </div>
    </Link>
  );
}
