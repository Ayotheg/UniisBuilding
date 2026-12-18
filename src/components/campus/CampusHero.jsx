import Link from "next/link";
import { ArrowLeft, PlusSquare } from "@phosphor-icons/react/dist/ssr";
import FitGlyph from "@/components/glyph/FitGlyph";
import Pill from "@/components/ui/Pill";
import CampusStats from "@/components/campus/CampusStats";

export default function CampusHero({ campus }) {
  // Cap max font size for short abbreviations like UI / CU so they stay balanced
  const maxGlyphSize = campus.short.length <= 2 ? 210 : 280;

  return (
    <section className="space-y-6">
      {/* Top Action Row */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/campuses"
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[14px] font-medium text-[#525866] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <ArrowLeft size={16} weight="regular" />
          <span>All campuses</span>
        </Link>

        <Link
          href={`/submit?campus=${campus.slug}`}
          className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          <PlusSquare size={17} weight="regular" />
          <span>Submit to {campus.short}</span>
        </Link>
      </div>

      {/* Signature Hero Glyph: Variable Rise + Halftone + Hairline + Campus Accent */}
      <FitGlyph
        text={campus.short}
        maxFontSize={maxGlyphSize}
        cropRatio={0.72}
        interactive={true}
        variant="campus"
        accentColor={campus.color}
        showHalftone={true}
      />

      {/* Identity Block + Stats Strip */}
      <div className="flex flex-col gap-6 pt-1 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <h1 className="font-title text-[28px] sm:text-[36px] lg:text-[40px] font-bold leading-[1.1] tracking-[-0.03em] text-[#0B0C0E]">
              {campus.name}
            </h1>
            <p className="text-[14px] sm:text-[15px] text-[#6B7280]">
              {campus.city}, {campus.state} · {campus.tagline}
            </p>
          </div>

          {/* Landmark & Community Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {campus.landmarks.map((landmark) => (
              <Pill key={landmark}>{landmark}</Pill>
            ))}
            {campus.communities.map((comm) => (
              <Pill key={comm.name} dotColor={campus.color}>
                {comm.name}
              </Pill>
            ))}
          </div>
        </div>

        <div className="shrink-0">
          <CampusStats
            rank={campus.rank}
            productCount={campus.productCount}
            totalUpvotes={campus.totalUpvotes}
          />
        </div>
      </div>

      {/* Mobile full-width Submit CTA */}
      <div className="sm:hidden">
        <Link
          href={`/submit?campus=${campus.slug}`}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B0C0E] px-4 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <PlusSquare size={18} weight="regular" />
          <span>Submit to {campus.short}</span>
        </Link>
      </div>
    </section>
  );
}
