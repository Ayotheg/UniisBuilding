import Link from "next/link";
import { Compass, Buildings } from "@phosphor-icons/react/dist/ssr";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Page Not Found",
  description: "This page could not be found on UniBuilds.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F7F8] text-[#0B0C0E] flex flex-col">
      {/* Minimal Top Header */}
      <header className="w-full px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link
            href="/discover"
            aria-label="UniBuilds home"
            className="inline-flex items-center text-[#0B0C0E] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <UniBuildsLogo className="block h-6 sm:h-7 w-auto" animate ariaHidden />
          </Link>

          <BackButton fallbackHref="/discover" label="Go back" />
        </div>
      </header>

      {/* Centered Editorial 404 Card */}
      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-6 sm:px-6">
        <div className="card-ring w-full max-w-md rounded-3xl bg-white p-7 sm:p-9 text-center space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center rounded-full bg-[#EFEFF2] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#525866]">
              Error 404
            </span>

            <p
              aria-hidden="true"
              className="font-numbers tabular-nums text-[68px] sm:text-[84px] font-bold leading-none tracking-[-0.05em] text-[#0B0C0E]"
            >
              404
            </p>

            <h1 className="font-title text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#0B0C0E]">
              This build isn&apos;t on the map.
            </h1>

            <p className="mx-auto max-w-xs text-[14px] leading-relaxed text-[#6B7280]">
              The page, product, or campus you&apos;re looking for may have moved
              or been removed.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center pt-1">
            <Link
              href="/discover"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0B0C0E] px-5 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <Compass size={17} weight="duotone" />
              <span>Back to Discover</span>
            </Link>

            <Link
              href="/campuses"
              className="card-ring inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FAFAFC] px-5 text-[13.5px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#EFEFF2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <Buildings size={17} weight="duotone" className="text-[#525866]" />
              <span>Explore Campuses</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
