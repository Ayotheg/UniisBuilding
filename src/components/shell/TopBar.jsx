"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Buildings,
  UsersThree,
  Trophy,
  Plus,
  ShieldCheck,
  PencilLine,
} from "@phosphor-icons/react";
import SegmentedNav from "@/components/shell/SegmentedNav";
import Avatar from "@/components/ui/Avatar";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";
import { useUserProfile } from "@/lib/userProfileStore";
import { signInWithGoogle } from "@/lib/authClient";

const DESKTOP_NAV = [
  { key: "discover", href: "/discover", label: "Discover", icon: Compass, iconOnly: true },
  { key: "campuses", href: "/campuses", label: "Campuses", icon: Buildings, iconOnly: true },
  { key: "builders", href: "/builders", label: "Builders", icon: UsersThree, iconOnly: true },
  { key: "leaderboard", href: "/leaderboard", label: "Leaderboard", icon: Trophy, iconOnly: true },
];

export default function TopBar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [discoverVisits, setDiscoverVisits] = useState(1);
  const prevPathRef = useRef(pathname);
  const { profile, authenticated, hydrated } = useUserProfile();

  // Replay the wordmark write-on animation every time the user enters /discover
  useEffect(() => {
    if (pathname === "/discover" && prevPathRef.current !== "/discover") {
      setDiscoverVisits((n) => n + 1);
    }
    prevPathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeKey = pathname?.startsWith("/profile")
    ? "profile"
    : pathname?.startsWith("/leaderboard")
      ? "leaderboard"
      : pathname?.startsWith("/campus")
        ? "campuses"
        : pathname?.startsWith("/builder")
          ? "builders"
          : "discover";

  return (
    <header
      data-scrolled={scrolled ? "true" : "false"}
      className={`sticky top-0 z-40 h-14 md:h-16 w-full bg-white/80 backdrop-blur-xl transition-colors duration-150 ${
        scrolled ? "border-b border-[#E8E8EC]" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Wordmark */}
        <Link
          href="/discover"
          aria-label="UniBuilds home"
          onClick={() => {
            if (pathname === "/discover") {
              setDiscoverVisits((n) => n + 1);
            }
          }}
          className="inline-flex items-center text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-lg"
        >
          <UniBuildsLogo
            className="block h-6 md:h-7 w-auto"
            animate
            replayKey={discoverVisits}
            ariaHidden
          />
        </Link>

        {/* Center: Desktop Icon-Only Segmented Pill Nav */}
        <div className="hidden md:flex">
          <SegmentedNav
            items={DESKTOP_NAV}
            activeKey={activeKey}
            ariaLabel="Primary navigation"
          />
        </div>

        {/* Right: Desktop-only role-gated Admin/Editor & Submit icons + Avatar link to /profile */}
        <div className="flex items-center gap-2">
          {profile?.role === "admin" && (
            <Link
              href="/admin"
              aria-label="Admin moderation"
              title="Admin moderation"
              className="group relative hidden md:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E8EC] bg-white text-[#0B0C0E] transition-colors duration-150 hover:bg-[#EFEFF2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <ShieldCheck size={18} weight="duotone" />
              <span className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#0B0C0E] px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                Admin
              </span>
            </Link>
          )}

          {(profile?.role === "editor" || profile?.role === "admin") && (
            <Link
              href="/admin/stories"
              aria-label="Editorial Studio"
              title="Editorial Studio"
              className="group relative hidden md:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E8EC] bg-white text-[#0B0C0E] transition-colors duration-150 hover:bg-[#EFEFF2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <PencilLine size={18} weight="duotone" />
              <span className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#0B0C0E] px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                Studio
              </span>
            </Link>
          )}

          <Link
            href="/submit"
            aria-label="Submit product"
            title="Submit product"
            className="group relative hidden md:inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B0C0E] text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <Plus size={18} weight="bold" />
            <span className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#0B0C0E] px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
              Submit
            </span>
          </Link>

          {!hydrated ? (
            <span
              aria-hidden="true"
              className="h-8 w-8 animate-pulse rounded-full bg-[#EFEFF2]"
            />
          ) : authenticated ? (
            <Link
              href="/profile"
              aria-label="My Profile"
              title="My Profile"
              className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <Avatar
                src={profile.avatarUrl}
                name={profile.name}
                initials={profile.initials}
                bg={profile.avatarBg}
                size="sm"
              />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle(pathname || "/discover")}
              className="inline-flex h-9 items-center rounded-xl bg-[#0B0C0E] px-3.5 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
