"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  UploadSimple,
  CheckCircle,
  WarningCircle,
  Moon,
  Trash,
  Sparkle,
  ArrowFatUp,
  Wallet,
  GraduationCap,
  MapPin,
  Storefront,
  Wrench,
  UsersThree,
  Shapes,
  UserPlus,
  X,
} from "@phosphor-icons/react";
import {
  uploadProductLogo,
  submitProduct,
  submitCommunity,
  searchRegisteredBuilders,
} from "@/lib/submissionsClient";
import Avatar from "@/components/ui/Avatar";
import { signInWithGoogle } from "@/lib/authClient";
import { useUserProfile } from "@/lib/userProfileStore";
import SegmentedNav from "@/components/shell/SegmentedNav";
import BackButton from "@/components/ui/BackButton";

const SUBMIT_TYPE_TABS = [
  { key: "product", label: "Product" },
  { key: "community", label: "Community" },
];

const PREVIEW_CATEGORY_ICONS = {
  finance: Wallet,
  education: GraduationCap,
  navigation: MapPin,
  commerce: Storefront,
  utilities: Wrench,
  social: UsersThree,
  others: Shapes,
};

export default function SubmitProductForm({
  campuses = [],
  categories = [],
}) {
  const searchParams = useSearchParams();
  const { profile, hydrated, authenticated } = useUserProfile();
  const fileInputRef = useRef(null);

  const queryCampus = searchParams.get("campus") || "";
  const queryNewCampus = searchParams.get("newCampus") === "1";
  const queryType =
    searchParams.get("type") === "community" ? "community" : "product";

  const [submitType, setSubmitType] = useState(queryType);
  const [commName, setCommName] = useState("");
  const [commUrl, setCommUrl] = useState("");
  const [submittedCommunity, setSubmittedCommunity] = useState(null);

  // Always sync active tab & campus when navigating via query params (e.g. /submit?type=community)
  useEffect(() => {
    setSubmitType(queryType);
  }, [queryType]);

  useEffect(() => {
    if (queryNewCampus) {
      setCampusSlug("__other__");
    } else if (queryCampus) {
      setCampusSlug(queryCampus);
    }
  }, [queryCampus, queryNewCampus]);

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [campusSlug, setCampusSlug] = useState(
    queryNewCampus ? "__other__" : queryCampus || campuses[0]?.slug || "futa"
  );
  const [newCampusName, setNewCampusName] = useState("");
  const [newCampusShort, setNewCampusShort] = useState("");
  const [newCampusCity, setNewCampusCity] = useState("");
  const [newCampusState, setNewCampusState] = useState("");
  const [category, setCategory] = useState(categories[0]?.slug || "utilities");
  const [altTo, setAltTo] = useState("");
  const [description, setDescription] = useState("");

  // Co-builder / collaborator tagging (registered users by @handle, any campus)
  const [collaborators, setCollaborators] = useState([]);
  const [collabQuery, setCollabQuery] = useState("");
  const [collabResults, setCollabResults] = useState([]);
  const [searchingCollab, setSearchingCollab] = useState(false);

  const [logoUrl, setLogoUrl] = useState("");
  const [logoPreview, setLogoPreview] = useState("");
  const [darkLogoWell, setDarkLogoWell] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [submittedProduct, setSubmittedProduct] = useState(null);

  // Sync default campus from user's captured school once hydrated (unless URL passed ?campus= or ?newCampus=1)
  useEffect(() => {
    if (!hydrated || queryCampus || queryNewCampus) return;
    if (
      profile?.campusSlug &&
      campuses.some((c) => c.slug === profile.campusSlug)
    ) {
      setCampusSlug(profile.campusSlug);
    }
  }, [hydrated, profile?.campusSlug, queryCampus, queryNewCampus, campuses]);

  // Live search registered builders by @handle or name across all campuses
  useEffect(() => {
    const cleaned = collabQuery.trim().replace(/^@/, "");
    if (cleaned.length < 2) {
      setCollabResults([]);
      setSearchingCollab(false);
      return;
    }

    let active = true;
    setSearchingCollab(true);
    const timer = setTimeout(async () => {
      const results = await searchRegisteredBuilders(cleaned);
      if (!active) return;
      const ownHandle = (profile?.handle || "").toLowerCase();
      const taken = new Set(collaborators.map((c) => c.handle.toLowerCase()));
      setCollabResults(
        results.filter(
          (b) =>
            b.handle.toLowerCase() !== ownHandle &&
            !taken.has(b.handle.toLowerCase())
        )
      );
      setSearchingCollab(false);
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [collabQuery, collaborators, profile?.handle]);

  const addCollaborator = (builder) => {
    if (collaborators.length >= 4) return;
    if (
      collaborators.some(
        (c) => c.handle.toLowerCase() === builder.handle.toLowerCase()
      )
    ) {
      return;
    }
    setCollaborators((prev) => [...prev, builder]);
    setCollabQuery("");
    setCollabResults([]);
  };

  const removeCollaborator = (handle) => {
    setCollaborators((prev) =>
      prev.filter((c) => c.handle.toLowerCase() !== handle.toLowerCase())
    );
  };

  const handleLogoSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Logo image must be under 2 MB.");
      return;
    }

    setErrorMsg("");
    setNeedsAuth(false);
    setUploadingLogo(true);

    const localPreviewUrl = URL.createObjectURL(file);
    setLogoPreview(localPreviewUrl);

    try {
      const res = await uploadProductLogo(file);
      setLogoUrl(res.publicUrl || res.cdnUrl || "");
      if (res.cdnUrl || res.publicUrl) {
        setLogoPreview(res.cdnUrl || res.publicUrl);
      }
    } catch (err) {
      const msg = err?.message || "Logo upload failed";
      if (msg.toLowerCase().includes("sign in")) {
        setNeedsAuth(true);
      }
      setErrorMsg(msg);
      setLogoPreview("");
      setLogoUrl("");
    } finally {
      setUploadingLogo(false);
    }
  };

  const clearLogo = () => {
    setLogoUrl("");
    setLogoPreview("");
    setDarkLogoWell(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setNeedsAuth(false);

    const trimmedName = name.trim();
    const trimmedTagline = tagline.trim();
    let normalizedUrl = liveUrl.trim();
    if (normalizedUrl && !/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = `https://${normalizedUrl}`;
    }

    if (trimmedName.length < 2) {
      setErrorMsg("Product name must be at least 2 characters.");
      return;
    }
    if (trimmedTagline.length < 6) {
      setErrorMsg("Add a short tagline (at least 6 characters).");
      return;
    }
    if (!normalizedUrl) {
      setErrorMsg("Enter the live URL where students can use your product.");
      return;
    }

    const isNewCampus = campusSlug === "__other__";
    if (isNewCampus && newCampusName.trim().length < 3) {
      setErrorMsg("Enter your university's full name (e.g. Babcock University).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitProduct({
        name: trimmedName,
        tagline: trimmedTagline,
        campusSlug: isNewCampus ? "" : campusSlug,
        newCampus: isNewCampus
          ? {
              name: newCampusName.trim(),
              short: newCampusShort.trim(),
              city: newCampusCity.trim(),
              state: newCampusState.trim(),
            }
          : undefined,
        category,
        liveUrl: normalizedUrl,
        altTo: altTo.trim() || undefined,
        description: description.trim() || undefined,
        collaboratorHandles: collaborators.map((c) => c.handle),
        logoUrl: logoUrl || undefined,
        darkLogoWell,
      });

      setSubmittedProduct(
        res.product || {
          name: trimmedName,
          campusSlug: isNewCampus
            ? (newCampusShort.trim() || newCampusName.trim())
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
            : campusSlug,
          campusShort: isNewCampus
            ? (newCampusShort.trim() || newCampusName.trim()).toUpperCase()
            : campuses.find((c) => c.slug === campusSlug)?.short ||
              campusSlug.toUpperCase(),
        }
      );
    } catch (err) {
      const msg = err?.message || "Could not submit product.";
      if (msg.toLowerCase().includes("sign in")) {
        setNeedsAuth(true);
      }
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCommunitySubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setNeedsAuth(false);

    const trimmedName = commName.trim();
    const trimmedUrl = commUrl.trim();
    if (trimmedName.length < 2) {
      setErrorMsg("Enter your community or club name (e.g. FUTA Techies, GDG OAU).");
      return;
    }
    if (!trimmedUrl) {
      setErrorMsg("Paste your community link (X/Twitter, WhatsApp, Telegram, GDG, or website).");
      return;
    }

    const isNewCampus = campusSlug === "__other__";
    if (isNewCampus && newCampusName.trim().length < 3) {
      setErrorMsg("Enter your university's full name (e.g. Babcock University).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitCommunity({
        name: trimmedName,
        url: trimmedUrl,
        campusSlug: isNewCampus ? undefined : campusSlug,
        newCampus: isNewCampus
          ? {
              name: newCampusName.trim(),
              short: newCampusShort.trim(),
              city: newCampusCity.trim(),
              state: newCampusState.trim(),
            }
          : undefined,
      });
      setSubmittedCommunity(
        res.community || {
          name: trimmedName,
          campusSlug: isNewCampus
            ? (newCampusShort.trim() || newCampusName.trim())
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
            : campusSlug,
          campusShort: isNewCampus
            ? (newCampusShort.trim() || newCampusName.trim()).toUpperCase()
            : campuses.find((c) => c.slug === campusSlug)?.short ||
              campusSlug.toUpperCase(),
        }
      );
    } catch (err) {
      const msg = err?.message || "Could not submit community.";
      if (msg.toLowerCase().includes("sign in")) {
        setNeedsAuth(true);
      }
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setName("");
    setTagline("");
    setLiveUrl("");
    setAltTo("");
    setDescription("");
    setCollaborators([]);
    setCollabQuery("");
    setCollabResults([]);
    setLogoUrl("");
    setLogoPreview("");
    setDarkLogoWell(false);
    setCommName("");
    setCommUrl("");
    setErrorMsg("");
    setSubmittedProduct(null);
    setSubmittedCommunity(null);
  };

  // Success confirmation state (Product or Community)
  if (submittedProduct || submittedCommunity) {
    const item = submittedProduct || submittedCommunity;
    const isComm = Boolean(submittedCommunity);
    return (
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <div className="card-ring rounded-3xl bg-white p-6 sm:p-8 text-center space-y-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#059669]/12 text-[#059669]">
            <CheckCircle size={26} weight="fill" />
          </span>

          <div className="space-y-1.5">
            <h1 className="font-title text-[22px] font-bold tracking-[-0.025em] text-[#0B0C0E]">
              {item.name} is in review
            </h1>
            <p className="mx-auto max-w-sm text-[14px] leading-relaxed text-[#6B7280]">
              {isComm ? (
                <>
                  Once approved,{" "}
                  <strong className="font-semibold text-[#0B0C0E]">
                    {item.name}
                  </strong>{" "}
                  will appear under Communities & Hubs on the{" "}
                  <strong className="font-semibold text-[#0B0C0E]">
                    {item.campusShort}
                  </strong>{" "}
                  page.
                </>
              ) : (
                <>
                  We review every submission quickly to keep the{" "}
                  <strong className="font-semibold text-[#0B0C0E]">
                    {item.campusShort}
                  </strong>{" "}
                  directory clean. Once approved, it goes live immediately and
                  counts on the leaderboard.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
            <Link
              href={`/campus/${item.campusSlug}`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026]"
            >
              <span>Explore {item.campusShort}</span>
              <ArrowUpRight size={15} weight="bold" />
            </Link>

            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#EFEFF2] px-4 text-[13.5px] font-medium text-[#3F4450] hover:text-[#0B0C0E] cursor-pointer"
            >
              Submit another
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isNewCampus = campusSlug === "__other__";
  const activeCampus = isNewCampus
    ? {
        slug: (newCampusShort.trim() || newCampusName.trim() || "your-campus")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, ""),
        short: (
          newCampusShort.trim() ||
          newCampusName
            .trim()
            .split(/\s+/)
            .map((w) => w[0])
            .join("") ||
          "NEW"
        )
          .toUpperCase()
          .slice(0, 10),
        color: "#0B0C0E",
      }
    : campuses.find((c) => c.slug === campusSlug);
  const activeCategoryObj = categories.find((c) => c.slug === category);
  const PreviewCatIcon = PREVIEW_CATEGORY_ICONS[category] || Wrench;
  const previewName = name.trim() || "Your Product";
  const previewTagline =
    tagline.trim() || "One-line summary of the campus problem you solve";
  const previewBuilderFirst = (profile?.name || "You").split(" ")[0];

  // Strict browse-only gate: guests cannot access the product/community submission form
  if (hydrated && !authenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-6 sm:px-6 sm:py-10 space-y-6">
        <BackButton fallbackHref="/discover" label="Back" />

        <div className="card-ring rounded-3xl bg-white p-6 sm:p-8 text-center space-y-5">
          <div className="space-y-1.5">
            <h1 className="font-title text-[22px] sm:text-[25px] font-bold tracking-[-0.025em] text-[#0B0C0E]">
              Sign in to submit
            </h1>
            <p className="mx-auto max-w-sm text-[14px] leading-relaxed text-[#6B7280]">
              You&apos;re browsing as a guest. Sign in with Google to submit a
              campus product or community and claim credit on your builder
              profile.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              signInWithGoogle(
                submitType === "community" ? "/submit?type=community" : "/submit"
              )
            }
            className="inline-flex h-11 w-full max-w-xs items-center justify-center gap-2.5 rounded-xl bg-[#0B0C0E] px-5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <span>Continue with Google</span>
          </button>

          <div>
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
    <div className="mx-auto max-w-xl px-4 py-6 sm:px-6 sm:py-10 lg:max-w-5xl lg:px-8">
      {/* Top Back + Title */}
      <div className="mb-6 space-y-2 lg:mb-8">
        <BackButton fallbackHref="/discover" label="Back" />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-title text-[26px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#0B0C0E]">
              {submitType === "community"
                ? "Add a campus community"
                : "Submit your product"}
            </h1>
            <p className="mt-1 text-[14px] text-[#6B7280]">
              {submitType === "community"
                ? "Lead a tech club, GDG chapter, or startup hub? List your link on your campus page."
                : "Shipped a live tool or startup on campus? Add it to the directory."}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Submission type"
            className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-[#EFEFF2] p-1"
          >
            {SUBMIT_TYPE_TABS.map((tab) => {
              const active = submitType === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setErrorMsg("");
                    setSubmitType(tab.key);
                  }}
                  className={`h-8 rounded-full px-3.5 text-[13px] font-medium transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    active
                      ? "bg-[#0B0C0E] text-white shadow-2xs"
                      : "text-[#525866] hover:text-[#0B0C0E]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Submission Form */}
        <div className="lg:col-span-7">
          {/* Inline Sign-In Prompt if unauthenticated */}
          {(needsAuth || (hydrated && !authenticated)) && (
            <div className="card-ring mb-5 flex flex-col gap-3 rounded-2xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Sparkle
                  size={18}
                  weight="duotone"
                  className="mt-0.5 shrink-0 text-[#1D4ED8]"
                />
                <div className="text-[13px] text-[#3F4450]">
                  <p className="font-semibold text-[#0B0C0E]">
                    Sign in with Google to submit
                  </p>
                  <p className="text-[#6B7280]">
                    We link submissions to your builder profile so you get
                    credit & approval alerts.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => signInWithGoogle("/submit")}
                className="h-9 shrink-0 rounded-xl bg-[#0B0C0E] px-3.5 text-[13px] font-medium text-white hover:bg-[#1E2026] cursor-pointer"
              >
                Continue with Google
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] px-4 py-3 text-[13.5px] text-[#9F1239]">
              <WarningCircle
                size={18}
                weight="fill"
                className="mt-0.5 shrink-0 text-[#C83E4D]"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {submitType === "community" ? (
            <form onSubmit={handleCommunitySubmit} className="space-y-5">
              <div className="card-ring rounded-3xl bg-white p-5 space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-[13px] font-medium text-[#3F4450]">
                    Community / Club name *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="e.g. FUTA Techies, GDG UNILAG, Babcock Devs"
                    value={commName}
                    onChange={(e) => setCommName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-medium text-[#3F4450]">
                    University *
                  </span>
                  <select
                    value={campusSlug}
                    onChange={(e) => setCampusSlug(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                  >
                    {campuses.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.short} — {c.name}
                      </option>
                    ))}
                    <option value="__other__">
                      + My university isn&apos;t listed (request new campus)
                    </option>
                  </select>
                </label>

                {campusSlug === "__other__" && (
                  <div className="space-y-3 rounded-2xl border border-[#E2E4E9] bg-[#F7F7F8] p-4">
                    <p className="text-[12.5px] font-medium text-[#3F4450]">
                      Put your university on UniBuilds
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <label className="block space-y-1 sm:col-span-2">
                        <span className="text-[12px] font-medium text-[#525866]">
                          University full name *
                        </span>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Babcock University"
                          value={newCampusName}
                          onChange={(e) => setNewCampusName(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[12px] font-medium text-[#525866]">
                          Acronym
                        </span>
                        <input
                          type="text"
                          maxLength={12}
                          placeholder="e.g. BU"
                          value={newCampusShort}
                          onChange={(e) =>
                            setNewCampusShort(e.target.value.toUpperCase())
                          }
                          className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] font-semibold uppercase text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                )}

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-medium text-[#3F4450]">
                    Community link *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="https://x.com/yourclub or WhatsApp / Telegram / GDG link"
                    value={commUrl}
                    onChange={(e) => setCommUrl(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                  />
                  <p className="text-[12px] text-[#8C93A3]">
                    Links to your X/Twitter, WhatsApp/Telegram invite, GDG
                    chapter, or club site.
                  </p>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B0C0E] px-5 text-[14.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
              >
                <span>
                  {submitting
                    ? "Submitting…"
                    : `Submit community to ${activeCampus?.short || "UniBuilds"}`}
                </span>
              </button>
            </form>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
        {/* Card 1: Product Logo + Live Squircle Preview */}
        <div className="card-ring rounded-3xl bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {/* Live Squircle Preview */}
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[30%] border transition-colors duration-150"
                style={{
                  backgroundColor: logoPreview
                    ? darkLogoWell
                      ? "#111214"
                      : "#FFFFFF"
                    : "#F4F5F8",
                  borderColor:
                    logoPreview && darkLogoWell
                      ? "rgba(255,255,255,0.16)"
                      : "#E4E6ED",
                }}
              >
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Product logo preview"
                    className="h-[72%] w-[72%] object-contain"
                  />
                ) : (
                  <UploadSimple
                    size={22}
                    weight="regular"
                    className="text-[#8C93A3]"
                  />
                )}
              </div>

              <div className="space-y-1">
                <p className="font-title text-[15px] font-bold text-[#0B0C0E]">
                  Product logo
                </p>
                <p className="text-[12.5px] text-[#6B7280]">
                  Square PNG, WebP, or SVG (max 2 MB)
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {logoPreview && (
                <button
                  type="button"
                  onClick={clearLogo}
                  aria-label="Remove logo"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.08] text-[#C83E4D] hover:bg-[#C83E4D]/15 cursor-pointer"
                >
                  <Trash size={16} weight="bold" />
                </button>
              )}

              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => fileInputRef.current?.click()}
                className="card-ring inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-medium text-[#0B0C0E] hover:bg-[#FAFAFC] disabled:opacity-50 cursor-pointer"
              >
                <UploadSimple size={15} weight="bold" />
                <span>{uploadingLogo ? "Uploading…" : logoPreview ? "Swap" : "Upload"}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/avif"
                onChange={handleLogoSelected}
                className="hidden"
              />
            </div>
          </div>

          {logoPreview && (
            <label className="flex items-center justify-between gap-3 border-t border-[#F0F1F4] pt-3.5 text-[13px] text-[#3F4450] cursor-pointer">
              <span className="flex items-center gap-2">
                <Moon size={15} weight="duotone" className="text-[#525866]" />
                <span>Use dark tile background (best for white logos)</span>
              </span>
              <input
                type="checkbox"
                checked={darkLogoWell}
                onChange={(e) => setDarkLogoWell(e.target.checked)}
                className="h-4 w-4 accent-[#0B0C0E] rounded"
              />
            </label>
          )}
        </div>

        {/* Card 2: Core Product Details */}
        <div className="card-ring rounded-3xl bg-white p-5 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-[#3F4450]">
              Product name *
            </span>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="e.g. Maps By FUTA"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-[#3F4450]">
              One-line tagline *
            </span>
            <input
              type="text"
              required
              maxLength={160}
              placeholder="e.g. Interactive campus navigation for lecture halls & offices"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-[#3F4450]">
              Live URL *
            </span>
            <input
              type="text"
              required
              placeholder="https://yourproduct.com"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#3F4450]">
                University *
              </span>
              <select
                value={campusSlug}
                onChange={(e) => setCampusSlug(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
              >
                {campuses.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.short} — {c.name}
                  </option>
                ))}
                <option value="__other__">+ My university isn’t listed</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#3F4450]">
                Category *
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Unlisted University Details (when "+ My university isn't listed" is selected) */}
          {isNewCampus && (
            <div className="rounded-2xl border border-[#E2E4E9] bg-[#FAFAFC] p-3.5 space-y-3">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#525866]">
                Put a new university on UniBuilds
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-[12px] font-medium text-[#525866]">
                    University full name *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Babcock University"
                    value={newCampusName}
                    onChange={(e) => setNewCampusName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    Short name *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    placeholder="e.g. BU"
                    value={newCampusShort}
                    onChange={(e) =>
                      setNewCampusShort(e.target.value.toUpperCase())
                    }
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] font-semibold uppercase text-[#0B0C0E] placeholder:font-normal placeholder:normal-case placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block min-w-0 space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    City (optional)
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Ilishan-Remo"
                    value={newCampusCity}
                    onChange={(e) => setNewCampusCity(e.target.value)}
                    className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>

                <label className="block min-w-0 space-y-1">
                  <span className="text-[12px] font-medium text-[#525866]">
                    State (optional)
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Ogun"
                    value={newCampusState}
                    onChange={(e) => setNewCampusState(e.target.value)}
                    className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                  />
                </label>
              </div>
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-[#3F4450]">
              Alternative to{" "}
              <span className="font-normal text-[#8C93A3]">(optional)</span>
            </span>
            <input
              type="text"
              maxLength={80}
              placeholder="e.g. WhatsApp broadcasts, manual bank tellers..."
              value={altTo}
              onChange={(e) => setAltTo(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E2E4E9] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-[#3F4450]">
              How it helps students{" "}
              <span className="font-normal text-[#8C93A3]">(optional)</span>
            </span>
            <textarea
              rows={3}
              maxLength={1200}
              placeholder="Briefly describe the campus headache it solves..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-none rounded-xl border border-[#E2E4E9] bg-white p-3.5 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
            />
          </label>

          {/* Tag Co-Builders / Collaborators (registered users across ANY campus) */}
          <div className="space-y-2 border-t border-[#F0F1F4] pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3F4450]">
                <UserPlus size={15} weight="duotone" className="text-[#525866]" />
                <span>
                  Tag co-builders{" "}
                  <span className="font-normal text-[#8C93A3]">(optional)</span>
                </span>
              </span>
              <span className="font-mono text-[11px] text-[#8C93A3]">
                {collaborators.length}/4
              </span>
            </div>

            {collaborators.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {collaborators.map((c) => (
                  <span
                    key={c.handle}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E4E9] bg-[#F7F7F8] py-1 pr-2 pl-1.5 text-[12.5px] font-medium text-[#0B0C0E]"
                  >
                    <Avatar
                      src={c.avatarUrl}
                      name={c.name}
                      initials={c.initials}
                      bg={c.avatarBg}
                      size="sm"
                      className="!h-5 !w-5 !text-[9px]"
                    />
                    <span>@{c.handle}</span>
                    {c.campusShort && (
                      <span className="font-mono text-[10.5px] text-[#8C93A3]">
                        · {c.campusShort}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeCollaborator(c.handle)}
                      aria-label={`Remove @${c.handle}`}
                      className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[#8C93A3] hover:bg-[#E5E7EB] hover:text-[#0B0C0E] cursor-pointer"
                    >
                      <X size={10} weight="bold" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {collaborators.length < 4 && (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search registered @username (any school)..."
                  value={collabQuery}
                  onChange={(e) => setCollabQuery(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3.5 text-[16px] sm:text-[13.5px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                />

                {collabQuery.trim().replace(/^@/, "").length >= 2 && (
                  <div className="card-ring absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl bg-white shadow-lg">
                    {searchingCollab ? (
                      <p className="px-3.5 py-2.5 text-[12.5px] text-[#8C93A3]">
                        Searching registered builders…
                      </p>
                    ) : collabResults.length === 0 ? (
                      <p className="px-3.5 py-2.5 text-[12.5px] text-[#8C93A3]">
                        No registered builder found. Make sure they signed in
                        and have a username.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#F0F1F4]">
                        {collabResults.map((b) => (
                          <button
                            key={b.handle}
                            type="button"
                            onClick={() => addCollaborator(b)}
                            className="flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-[#FAFAFC] cursor-pointer"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Avatar
                                src={b.avatarUrl}
                                name={b.name}
                                initials={b.initials}
                                bg={b.avatarBg}
                                size="sm"
                              />
                              <span className="min-w-0">
                                <span className="block truncate text-[13.5px] font-semibold text-[#0B0C0E]">
                                  {b.name}
                                </span>
                                <span className="block truncate font-mono text-[11.5px] text-[#8C93A3]">
                                  @{b.handle}
                                  {b.campusShort ? ` · ${b.campusShort}` : ""}
                                </span>
                              </span>
                            </span>
                            <span className="shrink-0 rounded-lg bg-[#EFEFF2] px-2 py-1 text-[11.5px] font-medium text-[#0B0C0E]">
                              + Tag
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <p className="text-[12px] text-[#8C93A3]">
              Built this with a teammate? Tag their UniBuilds @username—even if
              they attend another school—so it shows on both profiles.
            </p>
          </div>
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={submitting || uploadingLogo}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B0C0E] px-5 text-[14.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          <span>
            {submitting
              ? "Submitting…"
              : `Submit to ${activeCampus?.short || "UniBuilds"}`}
          </span>
        </button>
      </form>
          )}
        </div>

        {/* Right Column (Desktop Only): Sticky Live Preview Panel */}
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          {submitType === "community" ? (
            <div className="rounded-3xl border border-[#E8E9EF] bg-[#F1F2F6]/80 p-4 space-y-3">
              <span className="block px-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Live Preview · Communities & Hubs
              </span>

              <div className="card-ring flex items-center justify-between gap-3 rounded-[20px] bg-white px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="samsung-squircle-stage relative flex h-10 w-10 shrink-0 items-center justify-center text-[#181A1F]">
                    <UsersThree size={19} weight="duotone" />
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-white"
                      style={{ backgroundColor: activeCampus?.color || "#0B0C0E" }}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-title text-[14.5px] font-bold text-[#0B0C0E]">
                      {commName.trim() || "Your Campus Community"}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[#6B7280]">
                      Campus Tech Community · {activeCampus?.short || "CAMPUS"}
                    </p>
                  </div>
                </div>

                <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-[#F4F5F8] px-2.5 text-[11.5px] font-medium text-[#3F4450]">
                  <span>Visit</span>
                  <ArrowUpRight size={12} weight="bold" />
                </span>
              </div>
            </div>
          ) : (
          <>
          {/* Preview 1: Campus Pocket Tile */}
          <div className="rounded-3xl border border-[#E8E9EF] bg-[#F1F2F6]/80 p-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Live Preview · /campus/{activeCampus?.slug || "campus"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#3F4450]">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: activeCampus?.color || "#0B0C0E" }}
                />
                {activeCampus?.short || "CAMPUS"}
              </span>
            </div>

            <div className="mx-auto max-w-[232px]">
              <div className="samsung-pocket-tile group relative flex flex-col justify-between p-4">
                <div className="flex items-start justify-between">
                  <span className="rounded-full bg-[#F4F5F8] px-2 py-0.5 text-[10.5px] font-medium text-[#6B7280]">
                    {activeCategoryObj?.label || category}
                  </span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg text-[#9CA3AF]">
                    <ArrowUpRight size={14} weight="regular" />
                  </span>
                </div>

                {/* Curved Pocket Squircle Stage */}
                <div className="my-3.5 flex justify-center">
                  <div className="samsung-squircle-stage relative flex h-[90px] w-[90px] items-center justify-center overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-[15%] top-[20%] bottom-[15%] rounded-[14px] bg-[#E2E5EE]/80 shadow-inner"
                    />
                    <div
                      className="relative z-10 -translate-y-[7px] flex h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-[30%] border shadow-sm transition-transform duration-200 group-hover:-translate-y-[12px]"
                      style={{
                        backgroundColor: logoPreview
                          ? darkLogoWell
                            ? "#111214"
                            : "#FFFFFF"
                          : "#FFFFFF",
                        borderColor:
                          logoPreview && darkLogoWell
                            ? "rgba(255,255,255,0.16)"
                            : "rgba(226,228,233,0.95)",
                      }}
                    >
                      {logoPreview ? (
                        <img
                          src={logoPreview}
                          alt=""
                          className="h-[74%] w-[74%] object-contain"
                        />
                      ) : (
                        <PreviewCatIcon
                          size={22}
                          weight="duotone"
                          className="text-[#181A1F]"
                        />
                      )}
                    </div>
                    <svg
                      viewBox="0 0 100 100"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full drop-shadow-[0_-3px_5px_rgba(15,23,42,0.09)]"
                    >
                      <path
                        d="M 15 49 Q 50 63 85 49 L 85 78 Q 85 86 77 86 L 23 86 Q 15 86 15 78 Z"
                        fill="#FFFFFF"
                        stroke="#E3E6EE"
                        strokeWidth="1.35"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 20 53.5 Q 50 66 80 53.5"
                        fill="none"
                        stroke="#EFF1F6"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="space-y-0.5">
                    <p className="truncate font-title text-[15px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                      {previewName}
                    </p>
                    <p className="line-clamp-1 text-[12px] text-[#6B7280]">
                      {previewTagline}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="truncate text-[11px] text-[#8C93A3]">
                      {previewBuilderFirst}
                    </span>
                    <span className="card-ring inline-flex h-8 items-center gap-1 rounded-xl bg-white px-2.5 font-numbers tabular-nums text-[12.5px] font-semibold text-[#0B0C0E]">
                      <ArrowFatUp
                        size={13}
                        weight="regular"
                        className="text-[#6B7280]"
                      />
                      <span>1</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Preview 2: Discover Top Shipped Chart Row */}
          <div className="rounded-3xl border border-[#E8E9EF] bg-[#F1F2F6]/80 p-4 space-y-2.5">
            <span className="block px-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
              Discover Chart Row
            </span>

            <div className="card-ring flex items-center justify-between gap-2.5 rounded-2xl bg-white px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-5 text-center font-numbers text-[14px] font-bold text-[#0B0C0E]">
                  1
                </span>
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[30%] border p-1.5"
                  style={{
                    backgroundColor: logoPreview
                      ? darkLogoWell
                        ? "#111214"
                        : "#FFFFFF"
                      : "#EFEFF2",
                    borderColor:
                      logoPreview && darkLogoWell
                        ? "rgba(255,255,255,0.16)"
                        : "#E8E8EC",
                  }}
                >
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <PreviewCatIcon
                      size={20}
                      weight="regular"
                      className="text-[#3F4450]"
                    />
                  )}
                </span>

                <div className="min-w-0">
                  <p className="truncate font-title text-[14px] font-bold text-[#0B0C0E]">
                    {previewName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-[#6B7280]">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: activeCampus?.color || "#0B0C0E",
                      }}
                    />
                    <span className="font-medium text-[#525866]">
                      {activeCampus?.short || "CAMPUS"}
                    </span>
                    <span className="text-[#CBD0DC]">·</span>
                    <span className="truncate">
                      {activeCategoryObj?.label || category}
                    </span>
                  </p>
                </div>
              </div>

              <span className="card-ring inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 font-numbers text-[12.5px] font-semibold text-[#0B0C0E]">
                <ArrowFatUp
                  size={13}
                  weight="regular"
                  className="text-[#6B7280]"
                />
                <span>1</span>
              </span>
            </div>
          </div>

          {/* What happens next */}
          <div className="card-ring rounded-2xl bg-white p-4 space-y-2 text-[12.5px] text-[#6B7280]">
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
              How publishing works
            </p>
            <ol className="space-y-1.5 list-decimal pl-4">
              <li>
                We verify your live URL works for students on{" "}
                <strong className="font-medium text-[#0B0C0E]">
                  {activeCampus?.short || "your campus"}
                </strong>
                .
              </li>
              <li>
                Once approved, it appears immediately on{" "}
                <span className="font-mono text-[11.5px] text-[#3F4450]">
                  /campus/{activeCampus?.slug || "campus"}
                </span>{" "}
                and boosts your university’s leaderboard rank.
              </li>
            </ol>
          </div>
          </>
          )}
        </aside>
      </div>
    </div>
  );
}
