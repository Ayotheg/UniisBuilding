"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowClockwise, Compass, WifiSlash, WarningCircle } from "@phosphor-icons/react";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";

export default function RouteError({ error, reset }) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F7F8] text-[#0B0C0E] flex flex-col">
      <header className="w-full px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link
            href="/discover"
            aria-label="UniBuilds home"
            className="inline-flex items-center text-[#0B0C0E] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <UniBuildsLogo className="block h-6 sm:h-7 w-auto" animate={false} ariaHidden />
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-6 sm:px-6">
        <div className="card-ring w-full max-w-md rounded-3xl bg-white p-7 sm:p-9 text-center space-y-5">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C83E4D]/10 text-[#C83E4D]">
            {offline ? (
              <WifiSlash size={24} weight="duotone" />
            ) : (
              <WarningCircle size={24} weight="duotone" />
            )}
          </span>

          <div className="space-y-1.5">
            <h1 className="font-title text-[22px] font-bold tracking-[-0.025em] text-[#0B0C0E]">
              {offline ? "You're offline" : "Something went wrong"}
            </h1>
            <p className="text-[14px] leading-relaxed text-[#6B7280]">
              {offline
                ? "Reconnect and tap retry."
                : "Couldn't load this page. Tap retry."}
            </p>
            {error?.digest && (
              <p className="pt-1 font-mono text-[11px] text-[#8C93A3]">
                Ref: {error.digest}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center pt-1">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0B0C0E] px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#1E2026] cursor-pointer"
            >
              <ArrowClockwise size={16} weight="bold" />
              <span>Try again</span>
            </button>

            <Link
              href="/discover"
              className="card-ring inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FAFAFC] px-5 text-[13.5px] font-medium text-[#0B0C0E] transition-colors hover:bg-[#EFEFF2]"
            >
              <Compass size={17} weight="duotone" className="text-[#525866]" />
              <span>Back to Discover</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
