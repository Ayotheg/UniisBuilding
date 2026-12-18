"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Buildings,
  PlusSquare,
  Trophy,
} from "@phosphor-icons/react";

const DOCK_ITEMS = [
  { key: "discover", href: "/discover", label: "Discover", Icon: Compass },
  { key: "campuses", href: "/campuses", label: "Campuses", Icon: Buildings },
  {
    key: "submit",
    href: "/submit",
    label: "Submit",
    Icon: PlusSquare,
    emphasized: true,
  },
  {
    key: "leaderboard",
    href: "/discover#leaderboard",
    label: "Leaderboard",
    Icon: Trophy,
  },
];

export default function MobileDock() {
  const pathname = usePathname();
  const router = useRouter();
  const [hash, setHash] = useState("");

  useEffect(() => {
    const syncHash = () => {
      setHash(typeof window !== "undefined" ? window.location.hash : "");
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  // If landing on /discover#leaderboard from another page, ensure smooth scroll to #leaderboard
  useEffect(() => {
    if (pathname === "/discover" && hash === "#leaderboard") {
      const target = document.getElementById("leaderboard");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [pathname, hash]);

  const activeKey = pathname?.startsWith("/profile")
    ? null
    : pathname?.startsWith("/submit")
      ? "submit"
      : pathname?.startsWith("/campus")
        ? "campuses"
        : pathname === "/discover" && hash === "#leaderboard"
          ? "leaderboard"
          : pathname === "/discover" || pathname?.startsWith("/stories")
            ? "discover"
            : null;

  const handleDockClick = (e, key, href) => {
    if (key === "leaderboard") {
      if (pathname === "/discover") {
        e.preventDefault();
        setHash("#leaderboard");
        window.history.replaceState(null, "", "/discover#leaderboard");
        const el = document.getElementById("leaderboard");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }
      e.preventDefault();
      setHash("#leaderboard");
      router.push(href);
      return;
    }

    if (key === "discover") {
      setHash("");
      if (pathname === "/discover") {
        e.preventDefault();
        window.history.replaceState(null, "", "/discover");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    setHash("");
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <nav
        aria-label="Mobile navigation"
        className="floating-dock-shadow pointer-events-auto flex h-[60px] items-center gap-2 rounded-full bg-[#1C1E22] px-2.5"
      >
        {DOCK_ITEMS.map(({ key, href, label, Icon, emphasized }) => {
          const isActive = key === activeKey;
          return (
            <Link
              key={key}
              href={href}
              onClick={(e) => handleDockClick(e, key, href)}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center justify-center transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                isActive
                  ? "h-[46px] w-[52px] rounded-[16px] bg-white text-[#0B0C0E]"
                  : emphasized
                    ? "h-[46px] w-[46px] rounded-[16px] text-white/90 hover:text-white"
                    : "h-[46px] w-[46px] rounded-[16px] text-[#9CA3AF] hover:text-white"
              }`}
            >
              <Icon size={21} weight={isActive ? "fill" : "regular"} />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
