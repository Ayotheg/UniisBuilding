"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  UploadSimple,
  CheckCircle,
  WarningCircle,
  Trash,
  X,
} from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import BackButton from "@/components/ui/BackButton";
import LogoTile from "@/components/ui/LogoTile";
import { CAMPUSES } from "@/data/campuses";
import {
  useUserProfile,
  fetchUserProfile,
  resetUserProfileCache,
} from "@/lib/userProfileStore";
import { signInWithGoogle, signOutUser } from "@/lib/authClient";
import { uploadProductLogo } from "@/lib/submissionsClient";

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
  const router = useRouter();
  const { profile, authenticated, hydrated, updateProfile } = useUserProfile();

  const [notifPanelOpen, setNotifPanelOpen] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [nominateOpen, setNominateOpen] = useState(false);
  const [upvotesSheetOpen, setUpvotesSheetOpen] = useState(false);
  const [upvotedItems, setUpvotedItems] = useState([]);
  const [upvotedTotal, setUpvotedTotal] = useState(0);
  const [upvotedHasMore, setUpvotedHasMore] = useState(false);
  const [loadingUpvotes, setLoadingUpvotes] = useState(false);
  const [loadingMoreUpvotes, setLoadingMoreUpvotes] = useState(false);
  const [upvotesError, setUpvotesError] = useState("");
  const [unupvotingSlug, setUnupvotingSlug] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [signOutError, setSignOutError] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");

  // Story nomination form state
  const [nomName, setNomName] = useState("");
  const [nomHandle, setNomHandle] = useState("");
  const [nomCampus, setNomCampus] = useState("");
  const [nomWhatsapp, setNomWhatsapp] = useState("");
  const [nomReason, setNomReason] = useState("");
  const [nomSubmitting, setNomSubmitting] = useState(false);
  const [nomFeedback, setNomFeedback] = useState(null);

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

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoError("");
    try {
      const res = await uploadProductLogo(file);
      const nextUrl = res.cdnUrl || res.publicUrl;
      if (nextUrl) {
        await updateProfile({ avatarUrl: nextUrl });
        router.refresh();
      }
    } catch (err) {
      setPhotoError(err?.message || "Could not upload photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmitNomination = async (e) => {
    e.preventDefault();
    setNomFeedback(null);
    setNomSubmitting(true);
    try {
      const res = await fetch("/api/nominations", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          builderName: nomName,
          builderHandle: nomHandle,
          campusName: nomCampus,
          whatsappNumber: nomWhatsapp,
          reason: nomReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNomFeedback({
          type: "err",
          text: data?.error || "Could not submit nomination.",
        });
        return;
      }
      setNomFeedback({
        type: "ok",
        text: "Nomination sent to our Chief Editor! They'll reach out on WhatsApp.",
      });
      setNomName("");
      setNomHandle("");
      setNomCampus("");
      setNomWhatsapp("");
      setNomReason("");
    } catch (err) {
      setNomFeedback({
        type: "err",
        text: err?.message || "Something went wrong.",
      });
    } finally {
      setNomSubmitting(false);
    }
  };

  useEffect(() => {
    if (!deleteModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !deletingAccount) {
        setDeleteModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteModalOpen, deletingAccount]);

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") return;
    setDeletingAccount(true);
    setDeleteError("");
    try {
      const res = await fetch("/api/me", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(data?.error || "Could not delete your account.");
        setDeletingAccount(false);
        return;
      }
      resetUserProfileCache();
      window.location.assign("/?deleted=1");
    } catch (err) {
      setDeleteError(err?.message || "Could not delete your account.");
      setDeletingAccount(false);
    }
  };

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
    router.refresh();
  };

  const loadUpvotedProducts = async (offset = 0, append = false) => {
    if (append) {
      setLoadingMoreUpvotes(true);
    } else {
      setLoadingUpvotes(true);
      setUpvotesError("");
    }
    try {
      const res = await fetch(`/api/me/upvotes?limit=10&offset=${offset}`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not load upvoted products.");
      }
      const nextItems = Array.isArray(data.items) ? data.items : [];
      setUpvotedItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
      setUpvotedTotal(typeof data.total === "number" ? data.total : nextItems.length);
      setUpvotedHasMore(Boolean(data.hasMore));
    } catch (err) {
      setUpvotesError(err?.message || "Could not load upvoted products.");
    } finally {
      setLoadingUpvotes(false);
      setLoadingMoreUpvotes(false);
    }
  };

  const openUpvotesSheet = () => {
    setUpvotesSheetOpen(true);
    loadUpvotedProducts(0, false);
  };

  const handleRemoveUpvote = async (item) => {
    if (unupvotingSlug) return;
    setUnupvotingSlug(item.slug);
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(item.slug)}/upvote`,
        {
          method: "POST",
          credentials: "same-origin",
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return;

      setUpvotedItems((prev) => prev.filter((p) => p.slug !== item.slug));
      setUpvotedTotal((prev) => Math.max(0, prev - 1));
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("unibuilds:upvote-synced", {
            detail: {
              slug: item.slug,
              upvoted: Boolean(data.upvoted),
              count:
                typeof data.upvotes === "number"
                  ? data.upvotes
                  : Math.max(0, (item.upvotes ?? 1) - 1),
            },
          })
        );
      }
      fetchUserProfile({ force: true }).catch(() => {});
      router.refresh();
    } finally {
      setUnupvotingSlug(null);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-6 sm:px-6 sm:py-10 space-y-5">
        <div className="flex items-center gap-2.5">
          <BackButton fallbackHref="/discover" iconOnly ariaLabel="Go back" />
          <div className="h-7 w-32 animate-pulse rounded-xl bg-[#EFEFF2]" />
        </div>
        <div className="card-ring h-20 animate-pulse rounded-2xl bg-white" />
        <div className="card-ring h-48 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-6 sm:px-6 sm:py-10 space-y-6">
        <div className="flex items-center gap-2.5">
          <BackButton fallbackHref="/discover" iconOnly ariaLabel="Go back" />
          <h1 className="font-title text-[26px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#0B0C0E]">
            Profile
          </h1>
        </div>

        <div className="card-ring rounded-3xl bg-white p-6 sm:p-8 text-center space-y-5">
          <div className="space-y-1.5">
            <h2 className="font-title text-[21px] font-bold tracking-[-0.025em] text-[#0B0C0E]">
              Sign in to UniBuilds
            </h2>
            <p className="mx-auto max-w-sm text-[14px] leading-relaxed text-[#6B7280]">
              You&apos;re browsing as a guest. Sign in with Google to claim your
              builder profile, submit campus products, and upvote tools.
            </p>
          </div>

          <button
            type="button"
            onClick={() => signInWithGoogle("/profile")}
            className="inline-flex h-11 w-full max-w-xs items-center justify-center gap-2.5 rounded-xl bg-[#0B0C0E] px-5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="pt-1">
            <Link
              href="/discover"
              className="text-[13px] font-medium text-[#6B7280] hover:text-[#0B0C0E]"
            >
              Keep browsing as guest
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
            setSignOutError("");
            try {
              resetUserProfileCache();
              await signOutUser("/discover");
            } catch (err) {
              setSignOutError(err?.message || "Could not sign out. Try again.");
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

      {signOutError && (
        <div className="card-ring mb-5 flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-[13.5px] text-[#9F1239]">
          <span>{signOutError}</span>
          <button
            type="button"
            onClick={() => setSignOutError("")}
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
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFEFF2] px-2 py-0.5 text-[11px] font-medium text-[#3F4450]">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: activeCampus?.color || "#0B0C0E",
                      }}
                    />
                    {campusDisplayShort}
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[#1D4ED8]/10 px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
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
              <span className="flex min-w-0 items-center gap-2 text-[13px] text-[#6B7280]">
                <span
                  className={`truncate ${
                    !activeCampus && !profile.customCampusRequest
                      ? "font-medium text-[#1D4ED8]"
                      : ""
                  }`}
                >
                  {activeCampus || profile.customCampusRequest
                    ? campusDisplayShort
                    : "Choose school"}
                </span>
                <CaretRight
                  size={16}
                  weight="regular"
                  className="shrink-0 text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5"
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
            <button
              type="button"
              onClick={openUpvotesSheet}
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[#FAFAFC] cursor-pointer focus:outline-none focus-visible:bg-[#FAFAFC]"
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
            </button>

            {/* Public Builder Profile Toggle */}
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <span className="flex items-center gap-3">
                <Eye size={19} weight="regular" className="text-[#6B7280]" />
                <span className="text-[14.5px] font-medium text-[#0B0C0E]">
                  Public builder profile
                </span>
              </span>
              <ToggleSwitch
                checked={profile.publicProfile}
                onChange={(val) => updateProfile({ publicProfile: val })}
                label="Public builder profile"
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

            {/* Nominate a Builder Story (opens WhatsApp lead modal for Chief Editor) */}
            <button
              type="button"
              onClick={() => {
                setNomFeedback(null);
                setNominateOpen(true);
              }}
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[#FAFAFC] cursor-pointer focus:outline-none focus-visible:bg-[#FAFAFC]"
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
            </button>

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

            {/* Delete Account (hidden for admin accounts to prevent lockout) */}
            {authenticated && profile.role !== "admin" && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError("");
                  setDeleteConfirmText("");
                  setDeleteModalOpen(true);
                }}
                className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[#C83E4D]/[0.04] cursor-pointer focus:outline-none focus-visible:bg-[#C83E4D]/[0.06]"
              >
                <span className="flex items-center gap-3">
                  <Trash size={19} weight="regular" className="text-[#C83E4D]" />
                  <span className="text-[14.5px] font-medium text-[#C83E4D]">
                    Delete Account
                  </span>
                </span>
                <CaretRight
                  size={16}
                  weight="regular"
                  className="text-[#C83E4D]/60 transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </button>
            )}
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
            className="max-h-[88dvh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 sm:p-6 shadow-xl sm:rounded-3xl"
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

            {/* Profile Photo Preview + Upload Custom Photo / Reset to Google */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F7F7F8] px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-3">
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
                      Google photo or custom upload
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <label className="card-ring inline-flex h-8 items-center gap-1 rounded-xl bg-white px-2.5 text-[12px] font-medium text-[#0B0C0E] hover:bg-[#FAFAFC] cursor-pointer">
                    <UploadSimple size={13} weight="bold" />
                    <span>{uploadingPhoto ? "…" : "Change"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between px-1">
                {photoError ? (
                  <p className="text-[12px] text-[#C83E4D]">{photoError}</p>
                ) : (
                  <span />
                )}
                {authenticated && (
                  <button
                    type="button"
                    onClick={() => updateProfile({ avatarUrl: null })}
                    className="text-[11.5px] font-medium text-[#6B7280] hover:text-[#0B0C0E] cursor-pointer"
                  >
                    Reset to Google photo
                  </button>
                )}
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
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[14px] text-[#0B0C0E] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[12.5px] font-medium text-[#525866]">
                  Builder handle
                </span>
                <div className="flex h-10 w-full min-w-0 items-center rounded-xl border border-[#E2E4E9] bg-white px-3 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15">
                  <span className="shrink-0 font-mono text-[13px] text-[#8C93A3]">@</span>
                  <input
                    type="text"
                    value={draftHandle}
                    onChange={(e) =>
                      setDraftHandle(
                        e.target.value.replace(/\s+/g, "").toLowerCase()
                      )
                    }
                    className="min-w-0 flex-1 bg-transparent pl-1 text-[14px] text-[#0B0C0E] focus:outline-none"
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
                  className="h-10 w-full min-w-0 max-w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[14px] text-[#0B0C0E] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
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

              <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                <label className="block min-w-0 space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    X / Twitter
                  </span>
                  <input
                    type="text"
                    placeholder="@handle"
                    value={draftXHandle}
                    onChange={(e) => setDraftXHandle(e.target.value)}
                    className="h-9 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block min-w-0 space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    GitHub
                  </span>
                  <input
                    type="text"
                    placeholder="username"
                    value={draftGithubHandle}
                    onChange={(e) => setDraftGithubHandle(e.target.value)}
                    className="h-9 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block min-w-0 space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    LinkedIn
                  </span>
                  <input
                    type="text"
                    placeholder="in/username"
                    value={draftLinkedinUrl}
                    onChange={(e) => setDraftLinkedinUrl(e.target.value)}
                    className="h-9 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block min-w-0 space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    Website
                  </span>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={draftWebsiteUrl}
                    onChange={(e) => setDraftWebsiteUrl(e.target.value)}
                    className="h-9 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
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
      {/* Nominate a Builder Story Modal (WhatsApp Lead for Chief Editor) */}
      {nominateOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Nominate a builder story"
          onClick={() => setNominateOpen(false)}
        >
          <div
            className="max-h-[88dvh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 sm:p-6 shadow-xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                  Nominate a Builder Story
                </h2>
                <p className="text-[12.5px] text-[#6B7280]">
                  Suggest a student builder for our Chief Editor to interview.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNominateOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] cursor-pointer"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            {nomFeedback && (
              <div
                className={`mb-4 flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-[13px] ${
                  nomFeedback.type === "ok"
                    ? "border-[#059669]/25 bg-[#059669]/[0.07] text-[#065F46]"
                    : "border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] text-[#9F1239]"
                }`}
              >
                {nomFeedback.type === "ok" ? (
                  <CheckCircle size={17} weight="fill" className="shrink-0 text-[#059669]" />
                ) : (
                  <WarningCircle size={17} weight="fill" className="shrink-0 text-[#C83E4D]" />
                )}
                <span>{nomFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmitNomination} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[12.5px] font-medium text-[#525866]">
                    Builder&apos;s name *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tunde Bakare"
                    value={nomName}
                    onChange={(e) => setNomName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12.5px] font-medium text-[#525866]">
                    @username (optional)
                  </span>
                  <input
                    type="text"
                    placeholder="@handle"
                    value={nomHandle}
                    onChange={(e) => setNomHandle(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[12.5px] font-medium text-[#525866]">
                    University *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FUTA, UNILAG, OAU"
                    value={nomCampus}
                    onChange={(e) => setNomCampus(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12.5px] font-medium text-[#525866]">
                    WhatsApp number *
                  </span>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 0803 123 4567"
                    value={nomWhatsapp}
                    onChange={(e) => setNomWhatsapp(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[12.5px] font-medium text-[#525866]">
                  Why should we feature them? *
                </span>
                <textarea
                  rows={3}
                  required
                  maxLength={400}
                  placeholder="What did they build on campus and what impact has it had?"
                  value={nomReason}
                  onChange={(e) => setNomReason(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[#E2E4E9] bg-white p-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={nomSubmitting}
                className="h-11 w-full rounded-xl bg-[#0B0C0E] px-4 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
              >
                {nomSubmitting ? "Sending nomination…" : "Send nomination"}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Delete Account Confirmation Modal */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Delete account confirmation"
          onClick={() => !deletingAccount && setDeleteModalOpen(false)}
        >
          <div
            className="max-h-[88dvh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 sm:p-6 shadow-xl sm:rounded-3xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C83E4D]/12 text-[#C83E4D]">
                  <Trash size={20} weight="duotone" />
                </span>
                <div>
                  <h2 className="font-title text-[18px] font-bold text-[#0B0C0E]">
                    Delete your account?
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280]">
                    This permanently removes your profile & data.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] cursor-pointer"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            <p className="text-[13.5px] leading-relaxed text-[#3F4450]">
              Your public builder page (<span className="font-mono text-[12.5px]">@{profile.handle}</span>),
              submitted products (including co-built ones you submitted), published builder stories featuring you,
              uploaded images, upvotes, and co-builder tags will be permanently deleted and cannot be undone.
            </p>

            <label className="block space-y-1.5">
              <span className="text-[12.5px] font-medium text-[#525866]">
                Type <strong className="font-mono text-[#0B0C0E]">DELETE</strong> to confirm
              </span>
              <input
                type="text"
                autoComplete="off"
                placeholder="DELETE"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                disabled={deletingAccount}
                className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 font-mono text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#C83E4D] focus:outline-none"
              />
            </label>

            {deleteError && (
              <div className="rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] px-3.5 py-2.5 text-[13px] text-[#9F1239]">
                {deleteError}
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                className="h-10 flex-1 rounded-xl bg-[#EFEFF2] text-[13.5px] font-medium text-[#3F4450] hover:text-[#0B0C0E] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deletingAccount ||
                  deleteConfirmText.trim().toUpperCase() !== "DELETE"
                }
                onClick={handleDeleteAccount}
                className="h-10 flex-1 rounded-xl bg-[#C83E4D] text-[13.5px] font-semibold text-white hover:bg-[#B02E3C] disabled:opacity-45 cursor-pointer"
              >
                {deletingAccount ? "Deleting…" : "Yes, delete"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Upvoted Products Paginated Sheet */}
      {upvotesSheetOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Upvoted products"
          onClick={() => setUpvotesSheetOpen(false)}
        >
          <div
            className="max-h-[82dvh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 sm:p-6 shadow-xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                  Upvoted Products
                </h2>
                <p className="text-[12.5px] text-[#6B7280]">
                  {upvotedTotal === 0
                    ? "Products you upvote appear here."
                    : `Showing ${upvotedItems.length} of ${upvotedTotal}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUpvotesSheetOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            {loadingUpvotes ? (
              <div className="space-y-2.5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-2xl bg-[#F4F5F8]"
                  />
                ))}
              </div>
            ) : upvotesError ? (
              <div className="rounded-2xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] px-4 py-3 text-[13px] text-[#9F1239]">
                {upvotesError}
              </div>
            ) : upvotedItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E2E4E9] px-5 py-10 text-center space-y-2">
                <p className="font-title text-[15px] font-bold text-[#0B0C0E]">
                  No upvoted products yet
                </p>
                <p className="text-[13px] text-[#6B7280]">
                  Tap the upvote button on student tools you like to save them
                  here.
                </p>
                <Link
                  href="/discover"
                  onClick={() => setUpvotesSheetOpen(false)}
                  className="mt-2 inline-flex h-9 items-center rounded-xl bg-[#0B0C0E] px-4 text-[13px] font-medium text-white hover:bg-[#1E2026]"
                >
                  Explore Discover
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {upvotedItems.map((item) => (
                  <div
                    key={item.slug}
                    className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#EFEFF2] bg-[#FAFAFC] p-2.5 transition-colors hover:bg-white"
                  >
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={() => setUpvotesSheetOpen(false)}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <LogoTile
                        iconName={item.iconName}
                        bg={item.logoBg}
                        color={item.logoColor}
                        logoUrl={item.logoUrl}
                        name={item.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate font-title text-[14px] font-bold text-[#0B0C0E]">
                            {item.name}
                          </p>
                          {item.campusShort && (
                            <span className="shrink-0 rounded-full bg-[#EFEFF2] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#525866]">
                              {item.campusShort}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[12px] text-[#6B7280]">
                          {item.tagline}
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      disabled={unupvotingSlug === item.slug}
                      onClick={() => handleRemoveUpvote(item)}
                      aria-label={`Remove upvote for ${item.name}`}
                      title="Remove upvote"
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[#1D4ED8]/30 bg-[#1D4ED8]/[0.07] px-2.5 font-numbers tabular-nums text-[12.5px] font-semibold text-[#1D4ED8] transition-colors hover:border-[#C83E4D]/35 hover:bg-[#C83E4D]/[0.08] hover:text-[#C83E4D] disabled:opacity-50 cursor-pointer"
                    >
                      <ArrowFatUp size={13} weight="fill" />
                      <span>{item.upvotes}</span>
                    </button>
                  </div>
                ))}

                {upvotedHasMore && (
                  <button
                    type="button"
                    disabled={loadingMoreUpvotes}
                    onClick={() =>
                      loadUpvotedProducts(upvotedItems.length, true)
                    }
                    className="mt-2 h-10 w-full rounded-xl bg-[#EFEFF2] text-[13px] font-medium text-[#3F4450] transition-colors hover:bg-[#E5E7EC] hover:text-[#0B0C0E] disabled:opacity-50 cursor-pointer"
                  >
                    {loadingMoreUpvotes ? "Loading…" : "Load more"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
