import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";
import FitGlyph from "@/components/glyph/FitGlyph";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";
import { getFooterCommunities } from "@/lib/queries";

const EXPLORE_LINKS = [
  { label: "Discover", href: "/discover" },
  { label: "Campuses", href: "/campuses" },
  { label: "Builders", href: "/builders" },
  { label: "Leaderboard", href: "/leaderboard" },
];

const CONTRIBUTE_LINKS = [
  { label: "Submit product", href: "/submit" },
  { label: "Add a community", href: "/submit?type=community" },
  { label: "Put your campus on the map", href: "/campuses/claim" },
];

export default async function Footer() {
  const partnerCommunities = await getFooterCommunities();

  return (
    <footer className="mt-16 border-t border-[#E8E8EC] bg-white">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-6 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Zone: Brand + Mission + CTA */}
          <div className="space-y-4 lg:col-span-5">
            <Link
              href="/discover"
              aria-label="UniBuilds home"
              className="inline-flex items-center text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-lg"
            >
              <UniBuildsLogo
                className="block h-6 w-auto"
                animate
                animateOnView
                ariaHidden
              />
            </Link>
            <p className="max-w-xs text-[14px] leading-relaxed text-[#6B7280]">
              Discover what students are shipping across campuses.
            </p>
            <div className="pt-1">
              <Link
                href="/campuses/claim"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                <span>Put your campus on the map</span>
                <ArrowUpRight size={15} weight="regular" />
              </Link>
            </div>
          </div>

          {/* Middle Zone: Link Columns */}
          <div
            className={`grid grid-cols-2 gap-8 lg:col-span-7 ${
              partnerCommunities.length > 0 ? "sm:grid-cols-3" : "sm:grid-cols-2"
            }`}
          >
            <div>
              <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Explore
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {EXPLORE_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-[14px] text-[#3F4450] transition-colors duration-150 hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Contribute
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {CONTRIBUTE_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-[14px] text-[#3F4450] transition-colors duration-150 hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Communities column — populated ONLY by admin-featured communities */}
            {partnerCommunities.length > 0 && (
              <div className="col-span-2 sm:col-span-1">
                <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                  Communities
                </h3>
                <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-1">
                  {partnerCommunities.map((comm) => (
                    <li key={comm.id || comm.name}>
                      <a
                        href={comm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[14px] text-[#3F4450] transition-colors duration-150 hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                      >
                        <span>{comm.name}</span>
                        <ArrowUpRight
                          size={12}
                          weight="regular"
                          className="text-[#9CA3AF]"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Meta Row */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F1F4] pt-5 font-mono text-[11px] uppercase tracking-[0.05em] text-[#8C93A3]">
          <span>© 2026 UniBuilds</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/privacy"
              className="transition-colors hover:text-[#0B0C0E]"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-[#0B0C0E]"
            >
              Terms
            </Link>
            <Link
              href="/guidelines"
              className="transition-colors hover:text-[#0B0C0E]"
            >
              Guidelines
            </Link>
          </div>
        </div>
      </div>

      {/* Full-width Mega Glyph along the bottom edge */}
      <div className="mx-auto max-w-6xl overflow-hidden px-3 sm:px-6 lg:px-8">
        <FitGlyph
          text="UniBuilds."
          maxFontSize={220}
          cropRatio={0.62}
          variant="footer"
          interactive={true}
          showHalftone={false}
        />
      </div>

      {/* Extra safe bottom breathing room on mobile so floating dock doesn't cover footer */}
      <div className="h-24 md:hidden" aria-hidden="true" />
    </footer>
  );
}
