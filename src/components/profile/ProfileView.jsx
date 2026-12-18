"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CaretRight,
  Buildings,
  RocketLaunch,
  ArrowFatUp,
  Eye,
  BellRinging,
  FileText,
  Headset,
  Sparkle,
  PencilLine,
  ShieldCheck,
  X,
} from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import BackButton from "@/components/ui/BackButton";
import { CAMPUSES } from "@/data/campuses";
import { useUserProfile } from "@/lib/userProfileStore";
import { signOutUser } from "@/lib/authClient";

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 ${
        checked ? "bg-[#059669]" : "bg-[#E2E4E9]"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? "translate-x-[22px]" : "translate-x-[2px]"
        }`}
      />
    </button>
  );
}

export default function ProfileView() {
  const { profile, authenticated, updateProfile } = useUserProfile();

  const [notifPanelOpen, setNotifPanelOpen] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [signedOutBanner, setSignedOutBanner] = useState(false);

  // Local draft fields inside the Edit Profile modal
  const [draftName, setDraftName] = useState(profile.name);
  const [draftHandle, setDraftHandle] = useState(profile.handle);
  const [draftCampusSlug, setDraftCampusSlug] = useState(
    profile.campusSlug || ""
  );
  const [draftQuote, setDraftQuote] = useState(profile.quote || "");
  const [draftXHandle, setDraftXHandle] = useState(profile.xHandle || "");
  const [draftGithubHandle, setDraftGithubHandle] = useState(
    profile.githubHandle || ""
  );
  const [draftLinkedinUrl, setDraftLinkedinUrl] = useState(
    profile.linkedinUrl || ""
  );
  const [draftWebsiteUrl, setDraftWebsiteUrl] = useState(
    profile.websiteUrl || ""
  );

  useEffect(() => {
    setDraftName(profile.name);
    setDraftHandle(profile.handle);
    setDraftCampusSlug(profile.campusSlug || "");
    setDraftQuote(profile.quote || "");
    setDraftXHandle(profile.xHandle || "");
    setDraftGithubHandle(profile.githubHandle || "");
    setDraftLinkedinUrl(profile.linkedinUrl || "");
    setDraftWebsiteUrl(profile.websiteUrl || "");
  }, [
    profile.name,
    profile.handle,
    profile.campusSlug,
    profile.quote,
    profile.xHandle,
    profile.githubHandle,
    profile.linkedinUrl,
    profile.websiteUrl,
  ]);

  const activeCampus = profile.campusSlug
    ? CAMPUSES.find((c) => c.slug === profile.campusSlug) || null
    : null;

  const campusDisplayShort = activeCampus
    ? activeCampus.short
    : profile.customCampusRequest || "Not set";

  const activeNotifCount = Object.values(profile.notifications || {}).filter(
    Boolean
  ).length;

  const handleSaveEdit = async () => {
    await updateProfile({
      name: draftName.trim() || profile.name,
      handle: draftHandle.trim() || profile.handle,
      campusSlug: draftCampusSlug || null,
      customCampusRequest: draftCampusSlug ? null : profile.customCampusRequest,
      quote: draftQuote.trim(),
      xHandle: draftXHandle.trim(),
      githubHandle: draftGithubHandle.trim(),
      linkedinUrl: draftLinkedinUrl.trim(),
      websiteUrl: draftWebsiteUrl.trim(),
    });
    setEditSheetOpen(false);
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header Row: Back + My Profile + Round Sign Out icon */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BackButton
            fallbackHref="/discover"
            iconOnly
            ariaLabel="Go back"
          />
          <h1 className="font-title text-[26px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#0B0C0E]">
            My Profile
          </h1>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!authenticated) {
              setSignedOutBanner(true);
              return;
            }
            const res = await signOutUser("/");
            if (!res.signedOut) {
              setSignedOutBanner(true);
            }
          }}
          aria-label="Sign out"
          title="Sign out"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#C83E4D] transition-colors duration-150 hover:bg-[#C83E4D]/10 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18.36 6.64A9 9 0 1 0 18.36 17.36" />
            <line x1="12" y1="12" x2="21" y2="12" />
            <polyline points="17.5 8.5 21 12 17.5 15.5" />
          </svg>
        </button>
      </div>

      {/* Preview sign-out toast (until Supabase Auth is wired) */}
      {signedOutBanner && (
        <div className="card-ring mb-5 flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-[13.5px] text-[#3F4450]">
          <span>Sign out will connect to Supabase Auth once wired.</span>
          <button
            type="button"
            onClick={() => setSignedOutBanner(false)}
            className="text-[#6B7280] hover:text-[#0B0C0E] cursor-pointer"
            aria-label="Dismiss"
          >
            <X size={16} weight="regular" />
          </button>
        </div>
      )}

      <div className="space-y-6">
        {/* Identity Card (tap to edit avatar, name, campus) */}
        <button
          type="button"
          onClick={() => setEditSheetOpen(true)}
          className="card-ring group flex w-full items-center justify-between gap-4 rounded-2xl bg-white p-4 text-left transition-colors duration-150 hover:bg-[#FAFAFC] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <Avatar
              src={profile.avatarUrl}
              name={profile.name}
              initials={profile.initials}
              bg={profile.avatarBg}
              size="md"
              showOnlineDot={true}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-title text-[16px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                  {profile.name}
                </p>
                {activeCampus || profile.customCampusRequest ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEFF2] px-2 py-0.5 text-[11px] font-medium text-[#3F4450]">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: activeCampus?.color || "#0B0C0E",
                      }}
                    />
                    {campusDisplayShort}
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-[#1D4ED8]/10 px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
                    + Add campus
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[13px] text-[#6B7280]">
                {profile.email} · @{profile.handle}
              </p>
            </div>
          </div>

          <CaretRight
            size={17}
            weight="regular"
            className="shrink-0 text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#0B0C0E]"
          />
        </button>

        {/* Prominent Admin & Chief Editor Banners */}
        {profile.role === "admin" && (
          <Link
            href="/admin"
            className="group flex w-full items-center justify-between gap-3 rounded-2xl bg-[#111214] p-4 text-white transition-transform duration-150 hover:-translate-y-0.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white">
                <ShieldCheck size={20} weight="duotone" />
              </span>
              <div className="min-w-0">
                <p className="font-title text-[15px] font-bold tracking-[-0.015em] text-white">
                  Open Admin Moderation
                </p>
                <p className="truncate text-[12px] text-white/65">
                  Approve or reject submitted campus products
                </p>
              </div>
            </div>
            <CaretRight
              size={17}
              weight="bold"
              className="shrink-0 text-white/65 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white"
            />
          </Link>
        )}

        {(profile.role === "editor" || profile.role === "admin") && (
          <Link
            href="/admin/stories"
            className="group flex w-full items-center justify-between gap-3 rounded-2xl bg-[#111214] p-4 text-white transition-transform duration-150 hover:-translate-y-0.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white">
                <PencilLine size={20} weight="duotone" />
              </span>
              <div className="min-w-0">
                <p className="font-title text-[15px] font-bold tracking-[-0.015em] text-white">
                  Open Editorial Studio
                </p>
                <p className="truncate text-[12px] text-white/65">
                  Write or edit Top Builder Stories
                </p>
              </div>
            </div>
            <CaretRight
              size={17}
              weight="bold"
              className="shrink-0 text-white/65 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white"
            />
          </Link>
        )}

        {/* Section 1: CAMPUS & ACTIVITY */}
        <section className="space-y-2.5">
          <h2 className="px-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
            Campus & Activity
          </h2>

          <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-2xl bg-white">
            {/* My Campus */}
            <button
              type="button"
              onClick={() => setEditSheetOpen(true)}
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[#FAFAFC] cursor-pointer focus:outline-none focus-visible:bg-[#FAFAFC]"
            >
              <span className="flex items-center gap-3">
                <Buildings size={19} weight="regular" className="text-[#6B7280]" />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  My Campus
                </span>
              </span>
              <span className="flex items-center gap-2 text-[13px] text-[#6B7280]">
                <span
                  className={
                    !activeCampus && !profile.customCampusRequest
                      ? "font-medium text-[#1D4ED8]"
                      : ""
                  }
                >
                  {activeCampus || profile.customCampusRequest
                    ? campusDisplayShort
                    : "Choose school"}
                </span>
                <CaretRight
                  size={16}
                  weight="regular"
                  className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </span>
            </button>

            {/* Submitted Products */}
            <Link
              href={
                profile.handle && profile.handle !== "guest"
                  ? `/builder/${profile.handle}`
                  : activeCampus
                    ? `/campus/${activeCampus.slug}`
                    : "/campuses"
              }
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC]"
            >
              <span className="flex items-center gap-3">
                <RocketLaunch
                  size={19}
                  weight="regular"
                  className="text-[#6B7280]"
                />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  My Public Builder Page
                </span>
              </span>
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-[#EFEFF2] px-2 py-0.5 font-numbers tabular-nums text-[12px] font-semibold text-[#3F4450]">
                  {profile.submittedCount ?? 0}
                </span>
                <CaretRight
                  size={16}
                  weight="regular"
                  className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </span>
            </Link>

            {/* Upvoted Products */}
            <Link
              href="/discover#leaderboard"
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC]"
            >
              <span className="flex items-center gap-3">
                <ArrowFatUp size={19} weight="regular" className="text-[#6B7280]" />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  Upvoted Products
                </span>
              </span>
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-[#EFEFF2] px-2 py-0.5 font-numbers tabular-nums text-[12px] font-semibold text-[#3F4450]">
                  {profile.upvotedCount ?? 0}
                </span>
                <CaretRight
                  size={16}
                  weight="regular"
                  className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </span>
            </Link>

            {/* Public Builder Profile Toggle */}
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <span className="flex items-center gap-3">
                <Eye size={19} weight="regular" className="text-[#6B7280]" />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  Show in Meet the Builders
                </span>
              </span>
              <ToggleSwitch
                checked={profile.publicProfile}
                onChange={(val) => updateProfile({ publicProfile: val })}
                label="Show in Meet the Builders"
              />
            </div>
          </div>
        </section>

        {/* Section 2: MORE & NOTIFICATIONS */}
        <section className="space-y-2.5">
          <h2 className="px-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
            More
          </h2>

          <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-2xl bg-white">
            {/* Notification Preferences (expandable inline toggles) */}
            <div>
              <button
                type="button"
                onClick={() => setNotifPanelOpen((prev) => !prev)}
                aria-expanded={notifPanelOpen}
                className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[#FAFAFC] cursor-pointer focus:outline-none focus-visible:bg-[#FAFAFC]"
              >
                <span className="flex items-center gap-3">
                  <span className="relative">
                    <BellRinging
                      size={19}
                      weight="regular"
                      className="text-[#6B7280]"
                    />
                    {activeNotifCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#1D4ED8] ring-2 ring-white"
                      />
                    )}
                  </span>
                  <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                    Notification Preferences
                  </span>
                </span>
                <span className="flex items-center gap-2 text-[12.5px] text-[#6B7280]">
                  <span className="font-numbers tabular-nums">
                    {activeNotifCount}/3 on
                  </span>
                  <CaretRight
                    size={16}
                    weight="regular"
                    className={`text-[#9CA3AF] transition-transform duration-150 ${
                      notifPanelOpen ? "rotate-90 text-[#0B0C0E]" : ""
                    }`}
                  />
                </span>
              </button>

              {notifPanelOpen && (
                <div className="space-y-3 border-t border-[#F0F1F4] bg-[#FAFAFC] px-4 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[13.5px] font-medium text-[#0B0C0E]">
                        Upvote milestones
                      </p>
                      <p className="text-[12px] text-[#6B7280]">
                        Alerts when your product hits 10, 50, or 100 upvotes
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={profile.notifications.upvotes}
                      onChange={(val) =>
                        updateProfile({ notifications: { upvotes: val } })
                      }
                      label="Upvote milestones"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[13.5px] font-medium text-[#0B0C0E]">
                        Submission approvals
                      </p>
                      <p className="text-[12px] text-[#6B7280]">
                        Know when your submitted product or campus goes live
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={profile.notifications.approvals}
                      onChange={(val) =>
                        updateProfile({ notifications: { approvals: val } })
                      }
                      label="Submission approvals"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[13.5px] font-medium text-[#0B0C0E]">
                        Weekly{" "}
                        {activeCampus ? activeCampus.short : "campus"} digest
                      </p>
                      <p className="text-[12px] text-[#6B7280]">
                        New tools shipped on your campus every Sunday
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={profile.notifications.weeklyDigest}
                      onChange={(val) =>
                        updateProfile({ notifications: { weeklyDigest: val } })
                      }
                      label="Weekly campus digest"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Nominate a Builder */}
            <Link
              href="/discover#builders"
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC]"
            >
              <span className="flex items-center gap-3">
                <Sparkle size={19} weight="regular" className="text-[#6B7280]" />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  Nominate a Builder Story
                </span>
              </span>
              <CaretRight
                size={16}
                weight="regular"
                className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>

            {/* Privacy Policy */}
            <Link
              href="/discover"
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC]"
            >
              <span className="flex items-center gap-3">
                <FileText size={19} weight="regular" className="text-[#6B7280]" />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  Privacy Policy
                </span>
              </span>
              <CaretRight
                size={16}
                weight="regular"
                className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>

            {/* Help & Support */}
            <Link
              href="/campuses"
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC]"
            >
              <span className="flex items-center gap-3">
                <Headset size={19} weight="regular" className="text-[#6B7280]" />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  Help and Support
                </span>
              </span>
              <CaretRight
                size={16}
                weight="regular"
                className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </section>
      </div>

      {/* Edit Profile Sheet/Modal */}
      {editSheetOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile"
          onClick={() => setEditSheetOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditSheetOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            {/* Synced Google Account Photo Preview */}
            <div className="flex items-center gap-3 rounded-2xl bg-[#F7F7F8] px-3.5 py-3">
              <Avatar
                src={profile.avatarUrl}
                name={draftName || profile.name}
                initials={profile.initials}
                bg={profile.avatarBg}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-[#0B0C0E]">
                  {draftName || profile.name}
                </p>
                <p className="truncate text-[12px] text-[#6B7280]">
                  Photo synced from your Google account
                </p>
              </div>
            </div>

            {/* Name, Handle & Campus */}
            <div className="mt-4 space-y-3.5">
              <label className="block space-y-1">
                <span className="text-[12.5px] font-medium text-[#525866]">
                  Display name
                </span>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[14px] text-[#0B0C0E] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[12.5px] font-medium text-[#525866]">
                  Builder handle
                </span>
                <div className="flex h-10 items-center rounded-xl border border-[#E2E4E9] bg-white px-3 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15">
                  <span className="font-mono text-[13px] text-[#8C93A3]">@</span>
                  <input
                    type="text"
                    value={draftHandle}
                    onChange={(e) =>
                      setDraftHandle(
                        e.target.value.replace(/\s+/g, "").toLowerCase()
                      )
                    }
                    className="w-full bg-transparent pl-1 text-[14px] text-[#0B0C0E] focus:outline-none"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-[12.5px] font-medium text-[#525866]">
                  University
                </span>
                <select
                  value={draftCampusSlug}
                  onChange={(e) => setDraftCampusSlug(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[14px] text-[#0B0C0E] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                >
                  <option value="">Select your university...</option>
                  {CAMPUSES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.short} — {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[12.5px] font-medium text-[#525866]">
                  Short bio
                </span>
                <textarea
                  rows={2}
                  maxLength={200}
                  placeholder="What do you build on campus?"
                  value={draftQuote}
                  onChange={(e) => setDraftQuote(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[#E2E4E9] bg-white p-2.5 text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    X / Twitter
                  </span>
                  <input
                    type="text"
                    placeholder="@handle"
                    value={draftXHandle}
                    onChange={(e) => setDraftXHandle(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    GitHub
                  </span>
                  <input
                    type="text"
                    placeholder="username"
                    value={draftGithubHandle}
                    onChange={(e) => setDraftGithubHandle(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    LinkedIn
                  </span>
                  <input
                    type="text"
                    placeholder="in/username"
                    value={draftLinkedinUrl}
                    onChange={(e) => setDraftLinkedinUrl(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    Website
                  </span>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={draftWebsiteUrl}
                    onChange={(e) => setDraftWebsiteUrl(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleSaveEdit}
                className="h-10 w-full rounded-xl bg-[#0B0C0E] px-4 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
