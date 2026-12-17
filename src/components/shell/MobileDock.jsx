"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Buildings,
  PlusSquare,
  Trophy,
  UserCircle,
} from "@phosphor-icons/react";

const DOCK_ITEMS = [
  { key: "discover", href: "/discover", label: "Discover", Icon: Compass },
  { key: "campuses", href: "/campuses", label: "Campuses", Icon: Buildings },
  {
    key: "submit",
    href: "/discover#submit",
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
  {
    key: "profile",
    href: "/discover#builders",
    label: "Profile",
    Icon: UserCircle,
  },
];

export default function MobileDock() {
  const pathname = usePathname();

  const activeKey =
    pathname?.startsWith("/campus") || pathname?.startsWith("/campuses")
      ? "campuses"
      : "discover";

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <nav
        aria-label="Mobile navigation"
        className="floating-dock-shadow pointer-events-auto flex h-[60px] items-center gap-1.5 rounded-full bg-[#1C1E22] px-2"
      >
        {DOCK_ITEMS.map(({ key, href, label, Icon, emphasized }) => {
          const isActive = key === activeKey;
          return (
            <Link
              key={key}
              href={href}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center justify-center transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                isActive
                  ? "h-[46px] w-[50px] rounded-[16px] bg-white text-[#0B0C0E]"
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
