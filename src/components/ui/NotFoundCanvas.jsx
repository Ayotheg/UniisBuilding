"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Buildings,
  Shuffle,
  Sparkle,
} from "@phosphor-icons/react";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";
import BackButton from "@/components/ui/BackButton";
import FitGlyph from "@/components/glyph/FitGlyph";

const SURPRISE_ROUTES = [
  "/discover",
  "/campuses",
  "/builders",
  "/leaderboard",
  "/stories",
  "/submit",
];

const INITIAL_CUBES = [
  { char: "4", baseRotate: -7, bg: "#0B0C0E", fg: "#FFFFFF" },
  { char: "0", baseRotate: 4, bg: "#1D4ED8", fg: "#FFFFFF" },
  { char: "4", baseRotate: -5, bg: "#0B0C0E", fg: "#FFFFFF" },
];

const POKE_MESSAGES = [
  "Tap the cubes — or head back to live student builds.",
  "Nice bounce. Still a 404 though.",
  "Okay, you're just having fun now.",
  "Certified cube nudger. Ready to ship?",
];

export default function NotFoundCanvas() {
  const pathname = usePathname();
  const router = useRouter();

  const [rotations, setRotations] = useState(
    INITIAL_CUBES.map((c) => c.baseRotate)
  );
  const [bouncingIdx, setBouncingIdx] = useState(null);
  const [pokes, setPokes] = useState(0);

  const handleCubeTap = (idx) => {
    setPokes((p) => p + 1);
    setBouncingIdx(idx);
    setRotations((prev) =>
      prev.map((deg, i) => {
        if (i !== idx) return deg;
        const delta = (Math.random() > 0.5 ? 1 : -1) * (14 + Math.round(Math.random() * 14));
        return deg + delta;
      })
    );
    window.setTimeout(() => {
      setBouncingIdx((cur) => (cur === idx ? null : cur));
    }, 260);
  };

  const handleSurprise = () => {
    const pick =
      SURPRISE_ROUTES[Math.floor(Math.random() * SURPRISE_ROUTES.length)];
    router.push(pick);
  };

  const pokeCaption =
    pokes === 0
      ? POKE_MESSAGES[0]
      : pokes < 3
        ? POKE_MESSAGES[1]
        : pokes < 6
          ? POKE_MESSAGES[2]
          : POKE_MESSAGES[3];

  return (
    <div
      className="relative min-h-screen overflow-x-clip bg-[#F7F7F8] text-[#0B0C0E] flex flex-col justify-between"
      style={{
        backgroundImage:
          "radial-gradient(rgba(11, 12, 14, 0.08) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Top Header */}
      <header className="relative z-20 w-full px-4 py-5 sm:px-6 lg:px-8">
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

      {/* Main Interactive Stage */}
      <main className="relative z-20 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-8 text-center sm:px-6">
        {/* Missing Route Telemetry Pill */}
        <div className="mb-7 inline-flex max-w-full items-center gap-2 rounded-full border border-[#E2E4E9] bg-white/90 px-3.5 py-1.5 font-mono text-[11.5px] text-[#525866] shadow-xs backdrop-blur-md">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#C83E4D]" />
          <span className="truncate">
            GET {pathname || "/404"}
          </span>
          <span className="shrink-0 text-[#8C93A3]">· 404</span>
        </div>

        {/* Interactive Frosted 4 · 0 · 4 Ice Cubes */}
        <div
          className="mb-8 flex items-center justify-center gap-3.5 sm:gap-5 select-none"
          aria-label="Interactive 404 cubes"
        >
          {INITIAL_CUBES.map((cube, idx) => {
            const isBouncing = bouncingIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCubeTap(idx)}
                aria-label={`Nudge cube ${cube.char}`}
                className="ice-cube-glass group relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-[26px] sm:rounded-[30px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
                style={{
                  transform: `translateY(${isBouncing ? "-14px" : "0px"}) rotate(${rotations[idx]}deg) scale(${isBouncing ? 1.07 : 1})`,
                  transition:
                    "transform 260ms cubic-bezier(0.22, 1.4, 0.36, 1)",
                }}
              >
                <span
                  className="ice-cube-logo-well flex h-[62%] w-[62%] items-center justify-center rounded-2xl font-numbers tabular-nums text-[38px] sm:text-[46px] font-bold leading-none transition-transform duration-150 group-hover:scale-105"
                  style={{
                    backgroundColor: cube.bg,
                    color: cube.fg,
                  }}
                >
                  {cube.char}
                </span>
              </button>
            );
          })}
        </div>

        {/* Copy */}
        <div className="space-y-2.5 max-w-md">
          <h1 className="font-title text-[26px] sm:text-[34px] font-bold leading-[1.12] tracking-[-0.03em] text-[#0B0C0E]">
            Nobody&apos;s shipped this page yet.
          </h1>
          <p className="text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#6B7280]">
            The link might be outdated, or the campus build you&apos;re looking
            for moved to a new address.
          </p>
          <p className="inline-flex items-center gap-1.5 pt-1 font-mono text-[11.5px] text-[#8C93A3]">
            <Sparkle size={12} weight="fill" className="text-[#1D4ED8]" />
            <span>{pokeCaption}</span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-7 flex w-full max-w-md flex-col gap-2.5 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:justify-center">
          <Link
            href="/discover"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0B0C0E] px-5 text-[13.5px] font-medium text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <Compass size={17} weight="duotone" />
            <span>Back to Discover</span>
          </Link>

          <Link
            href="/campuses"
            className="card-ring inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-4.5 text-[13.5px] font-medium text-[#0B0C0E] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FAFAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <Buildings size={17} weight="duotone" className="text-[#525866]" />
            <span>Campuses</span>
          </Link>

          <button
            type="button"
            onClick={handleSurprise}
            className="card-ring inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-4.5 text-[13.5px] font-medium text-[#3F4450] transition-all duration-150 hover:-translate-y-0.5 hover:text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <Shuffle size={16} weight="bold" className="text-[#1D4ED8]" />
            <span>Surprise me</span>
          </button>
        </div>
      </main>

      {/* Signature Cropped Architectural Watermark at Bottom */}
      <div className="pointer-events-none relative z-10 w-full overflow-hidden pt-4 opacity-55">
        <FitGlyph
          text="OFF THE MAP"
          variant="footer"
          cropRatio={0.62}
          maxFontSize={200}
        />
      </div>
    </div>
  );
}
