"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Plus,
  FloppyDisk,
  PaperPlaneTilt,
  CheckCircle,
  WarningCircle,
  LockKey,
  Article,
  SlidersHorizontal,
  CaretDown,
  UploadSimple,
  Trash,
  WhatsappLogo,
  Tray,
  X,
} from "@phosphor-icons/react";
import TiptapStoryEditor, {
  computeReadTime,
} from "@/components/editor/TiptapStoryEditor";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";
import {
  fetchEditorStories,
  saveEditorStory,
  deleteEditorStory,
  fetchStoryNominations,
  updateStoryNomination,
  deleteStoryNomination,
} from "@/lib/storiesAdminClient";
import { uploadProductLogo } from "@/lib/submissionsClient";
import { signInWithGoogle } from "@/lib/authClient";

function buildWhatsAppLink(rawPhone = "", builderName = "") {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return null;
  // Normalize Nigerian local numbers starting with 0 (e.g. 0803... -> 234803...)
  const intl =
    digits.length === 11 && digits.startsWith("0")
      ? `234${digits.slice(1)}`
      : digits;
  const msg = encodeURIComponent(
    `Hi ${builderName || "there"}! Reaching out from UniBuilds Editorial—you were nominated to be featured in a Top Builder Story!`
  );
  return `https://wa.me/${intl}?text=${msg}`;
}

const PORTRAIT_SWATCHES = [
  { hex: "#1F2937", label: "Slate" },
  { hex: "#1E3A8A", label: "Cobalt" },
  { hex: "#064E3B", label: "Emerald" },
  { hex: "#27272A", label: "Graphite" },
  { hex: "#312E81", label: "Indigo" },
];

function slugify(value = "") {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export default function ChiefEditorStudio({
  campuses = [],
  builders = [],
  products = [],
}) {
  const router = useRouter();
  const [stories, setStories] = useState([]);
  const [mode, setMode] = useState("loading"); // "loading" | "supabase" | "mock" | "unauthorized" | "forbidden"
  const [authErrorMsg, setAuthErrorMsg] = useState("");

  // Mobile-specific drawers so the phone writing screen stays clean & immediate
  const [mobileStoriesDrawerOpen, setMobileStoriesDrawerOpen] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [leadsOpen, setLeadsOpen] = useState(false);
  const [nominations, setNominations] = useState([]);
  const [deletingStory, setDeletingStory] = useState(false);

  // Active Story Form State (1:1 with Backend `POST /api/admin/stories`)
  const [storyKey, setStoryKey] = useState("new-0");
  const [isNew, setIsNew] = useState(true);
  const [slugTouched, setSlugTouched] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [quote, setQuote] = useState("");
  const [campusSlug, setCampusSlug] = useState(campuses[0]?.slug || "futa");
  const [builderHandle, setBuilderHandle] = useState(
    builders[0]?.handle || "ayotheg"
  );
  const [productSlug, setProductSlug] = useState("");
  const [portraitBg, setPortraitBg] = useState("#1F2937");
  const [portraitUrl, setPortraitUrl] = useState("");
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const [status, setStatus] = useState("draft");
  const [contentMd, setContentMd] = useState("");

  const [savingAction, setSavingAction] = useState(null); // "draft" | "published" | null
  const [feedback, setFeedback] = useState(null); // { type: "ok" | "err", text }

  const loadStories = async () => {
    try {
      const res = await fetchEditorStories();
      setMode(res.mode);
      setStories(res.stories);
    } catch (err) {
      if (err?.status === 401) {
        setMode("unauthorized");
        setAuthErrorMsg(err.message);
      } else if (err?.status === 403) {
        setMode("forbidden");
        setAuthErrorMsg(err.message);
      } else {
        setMode("supabase");
        setFeedback({
          type: "err",
          text: err?.message || "Failed to load stories",
        });
      }
    }
  };

  const loadNominations = async () => {
    try {
      const list = await fetchStoryNominations();
      setNominations(list);
    } catch {
      // Ignore if migration 0009 hasn't been run yet
    }
  };

  useEffect(() => {
    loadStories();
    loadNominations();
  }, []);

  const handleDeleteCurrentStory = async () => {
    if (isNew || !slug) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${title || slug}" permanently?`)
    ) {
      return;
    }
    setDeletingStory(true);
    setFeedback(null);
    try {
      await deleteEditorStory(slug);
      startNewDraft();
      await loadStories();
      setFeedback({ type: "ok", text: "Story deleted." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err?.message || "Could not delete story.",
      });
    } finally {
      setDeletingStory(false);
    }
  };

  const handleUpdateLead = async (id, nextStatus) => {
    try {
      await updateStoryNomination(id, nextStatus);
      await loadNominations();
    } catch {
      // Ignore
    }
  };

  const handleDeleteLead = async (id) => {
    try {
      await deleteStoryNomination(id);
      await loadNominations();
    } catch {
      // Ignore
    }
  };

  const campusProducts = useMemo(() => {
    return products.filter((p) => p.campusSlug === campusSlug);
  }, [products, campusSlug]);

  const campusBuilders = useMemo(() => {
    const matching = builders.filter((b) => b.campusSlug === campusSlug);
    return matching.length > 0 ? matching : builders;
  }, [builders, campusSlug]);

  const startNewDraft = () => {
    const defaultCampus = campuses[0]?.slug || "futa";
    const defaultBuilder =
      builders.find((b) => b.campusSlug === defaultCampus)?.handle ||
      builders[0]?.handle ||
      "";
    setIsNew(true);
    setSlugTouched(false);
    setTitle("");
    setSlug("");
    setQuote("");
    setCampusSlug(defaultCampus);
    setBuilderHandle(defaultBuilder);
    setProductSlug("");
    setPortraitBg("#1F2937");
    setPortraitUrl("");
    setStatus("draft");
    setContentMd("");
    setFeedback(null);
    setStoryKey(`new-${Date.now()}`);
    setMobileStoriesDrawerOpen(false);
  };

  const selectExistingStory = (item) => {
    setIsNew(false);
    setSlugTouched(true);
    setTitle(item.title || "");
    setSlug(item.slug || "");
    setQuote(item.quote || "");
    setCampusSlug(item.campuses?.slug || campuses[0]?.slug || "futa");
    setBuilderHandle(item.builders?.handle || "");
    setProductSlug(item.products?.slug || "");
    setPortraitBg(item.portrait_bg || "#1F2937");
    setPortraitUrl(item.portrait_url || "");
    setStatus(item.status || "draft");
    setContentMd(item.content_md || "");
    setFeedback(null);
    setStoryKey(`story-${item.slug}`);
    setMobileStoriesDrawerOpen(false);
  };

  const handleTitleChange = (nextTitle) => {
    setTitle(nextTitle);
    if (isNew && !slugTouched) {
      setSlug(slugify(nextTitle));
    }
  };

  const handleSave = async (targetStatus) => {
    setFeedback(null);
    const finalSlug = slugify(slug || title || quote);
    if (!finalSlug || !quote.trim() || !builderHandle.trim() || !campusSlug) {
      setMobileDetailsOpen(true);
      setFeedback({
        type: "err",
        text: "Headline, spotlight quote, campus, and builder handle are required.",
      });
      return;
    }

    const { readTime } = computeReadTime(contentMd);
    setSavingAction(targetStatus);

    try {
      const payload = {
        slug: finalSlug,
        title: title.trim() || null,
        quote: quote.trim(),
        contentMd,
        readTime,
        portraitBg,
        portraitUrl: portraitUrl.trim() || null,
        builderHandle: builderHandle.trim().replace(/^@/, ""),
        campusSlug,
        productSlug: productSlug || null,
        status: targetStatus,
      };

      await saveEditorStory(payload);
      setSlug(finalSlug);
      setStatus(targetStatus);
      setIsNew(false);
      setSlugTouched(true);
      await loadStories();
      router.refresh();
      setFeedback({
        type: "ok",
        text:
          targetStatus === "published"
            ? `Published — live on Discover and /stories/${finalSlug}`
            : "Draft saved.",
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err?.message || "Could not save story.",
      });
    } finally {
      setSavingAction(null);
    }
  };

  // Role gate UI when Supabase is live and caller isn't signed in or lacks editor/admin role
  if (mode === "unauthorized" || mode === "forbidden") {
    return (
      <div className="min-h-screen bg-[#F7F7F8] flex items-center justify-center p-4">
        <div className="card-ring w-full max-w-md rounded-3xl bg-white p-6 text-center space-y-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEFF2] text-[#0B0C0E]">
            <LockKey size={24} weight="duotone" />
          </span>
          <div className="space-y-1">
            <h1 className="font-title text-[20px] font-bold text-[#0B0C0E]">
              {mode === "unauthorized"
                ? "Chief Editor Sign-In Required"
                : "Editorial Access Only"}
            </h1>
            <p className="text-[13.5px] text-[#6B7280] leading-relaxed">
              {mode === "unauthorized"
                ? "Sign in with your Google account to open the UniBuilds Editorial Studio."
                : authErrorMsg ||
                  "Your account needs the 'editor' or 'admin' role in Supabase public.builders to publish stories."}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            {mode === "unauthorized" && (
              <button
                type="button"
                onClick={() => signInWithGoogle("/admin/stories")}
                className="h-10 w-full rounded-xl bg-[#0B0C0E] text-[13.5px] font-medium text-white hover:bg-[#1E2026] cursor-pointer"
              >
                Continue with Google
              </button>
            )}
            <Link
              href="/discover"
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#EFEFF2] text-[13.5px] font-medium text-[#3F4450] hover:text-[#0B0C0E]"
            >
              Back to Discover
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeCampusObj = campuses.find((c) => c.slug === campusSlug);
  const activeProductObj = products.find((p) => p.slug === productSlug);
  const activeBuilderObj = builders.find(
    (b) => b.handle === builderHandle.trim().replace(/^@/, "")
  );
  const effectivePortraitUrl =
    portraitUrl.trim() || activeBuilderObj?.avatarUrl || null;

  const handlePortraitUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingPortrait(true);
    setFeedback(null);
    try {
      const res = await uploadProductLogo(file);
      setPortraitUrl(res.publicUrl || res.cdnUrl || "");
    } catch (err) {
      setFeedback({
        type: "err",
        text: err?.message || "Failed to upload builder portrait.",
      });
    } finally {
      setUploadingPortrait(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#0B0C0E] pb-16">
      {/* Un-cramped Mobile & Desktop Top Action Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-[#E8E8EC] bg-white/92 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Left: Back + Brand/Studio + Mobile Stories Drawer Button */}
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/discover"
              aria-label="Back to Discover"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#525866] hover:bg-[#EFEFF2] hover:text-[#0B0C0E]"
            >
              <ArrowLeft size={18} weight="regular" />
            </Link>

            <UniBuildsLogo
              className="hidden sm:block h-5 w-auto text-[#0B0C0E]"
              animate={false}
            />

            <span className="hidden sm:inline-flex rounded-full bg-[#EFEFF2] px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#525866]">
              Editorial Studio
            </span>

            {/* Mobile-only compact Stories Drawer Pill (replaces giant top list on phones!) */}
            <button
              type="button"
              onClick={() => setMobileStoriesDrawerOpen(true)}
              aria-label={`Stories (${stories.length})`}
              className="card-ring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white px-2 sm:px-2.5 text-[12.5px] font-medium text-[#0B0C0E] lg:hidden cursor-pointer"
            >
              <Article size={15} weight="duotone" className="text-[#525866]" />
              <span className="hidden sm:inline">Stories</span>
              <span className="rounded-full bg-[#EFEFF2] px-1.5 py-0.2 font-numbers tabular-nums text-[11px] font-semibold text-[#525866]">
                {stories.length}
              </span>
            </button>

            <button
              type="button"
              onClick={startNewDraft}
              aria-label="New story"
              title="New story"
              className="card-ring inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#0B0C0E] lg:hidden cursor-pointer"
            >
              <Plus size={15} weight="bold" />
            </button>
          </div>

          {/* Right: Story Leads + Live View + Delete + Save Draft + Publish */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setLeadsOpen(true)}
              aria-label="Story nominations"
              title="Story nominations"
              className="card-ring relative inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-2.5 text-[12.5px] font-medium text-[#0B0C0E] hover:bg-[#FAFAFC] cursor-pointer"
            >
              <Tray size={16} weight="duotone" className="text-[#525866]" />
              <span className="hidden sm:inline">Leads</span>
              {nominations.filter((n) => n.status === "new").length > 0 && (
                <span className="rounded-full bg-[#1D4ED8] px-1.5 py-0.2 font-numbers tabular-nums text-[10.5px] font-semibold text-white">
                  {nominations.filter((n) => n.status === "new").length}
                </span>
              )}
            </button>

            {!isNew && slug && (
              <button
                type="button"
                disabled={deletingStory}
                onClick={handleDeleteCurrentStory}
                aria-label="Delete story"
                title="Delete story"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.08] text-[#C83E4D] transition-colors duration-150 hover:bg-[#C83E4D]/15 disabled:opacity-50 cursor-pointer"
              >
                <Trash size={16} weight="bold" />
              </button>
            )}

            {!isNew && slug && status === "published" && (
              <Link
                href={`/stories/${slug}`}
                target="_blank"
                aria-label="View published story"
                className="inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-1 rounded-xl sm:px-3 text-[13px] font-medium text-[#525866] hover:bg-[#EFEFF2] hover:text-[#0B0C0E]"
              >
                <span className="hidden sm:inline">View</span>
                <ArrowUpRight size={15} weight="regular" />
              </Link>
            )}

            <button
              type="button"
              disabled={Boolean(savingAction)}
              onClick={() => handleSave("draft")}
              aria-label="Save draft"
              title="Save draft"
              className="card-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-2.5 sm:px-3.5 text-[13px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#FAFAFC] disabled:opacity-50 cursor-pointer"
            >
              <FloppyDisk size={16} weight="regular" />
              <span className="hidden sm:inline">
                {savingAction === "draft" ? "Saving…" : "Save draft"}
              </span>
            </button>

            <button
              type="button"
              disabled={Boolean(savingAction)}
              onClick={() => handleSave("published")}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-2.5 sm:px-4 text-[12.5px] sm:text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
            >
              <PaperPlaneTilt size={14} weight="fill" />
              <span>
                {savingAction === "published" ? "Publishing…" : "Publish"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-3 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        {feedback && (
          <div
            className={`mb-4 flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[13px] sm:text-[13.5px] ${
              feedback.type === "ok"
                ? "border-[#059669]/25 bg-[#059669]/[0.07] text-[#065F46]"
                : "border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] text-[#9F1239]"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle
                size={18}
                weight="fill"
                className="mt-0.5 shrink-0 text-[#059669]"
              />
            ) : (
              <WarningCircle
                size={18}
                weight="fill"
                className="mt-0.5 shrink-0 text-[#C83E4D]"
              />
            )}
            <span className="min-w-0 break-words">{feedback.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Desktop Left Rail: Stories & Drafts List (hidden on mobile in favor of bottom drawer) */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                Stories ({stories.length})
              </h2>
              <button
                type="button"
                onClick={startNewDraft}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[12px] font-medium text-[#0B0C0E] card-ring hover:bg-[#FAFAFC] cursor-pointer"
              >
                <Plus size={12} weight="bold" />
                <span>New story</span>
              </button>
            </div>

            <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-2xl bg-white">
              {stories.length === 0 ? (
                <p className="p-4 text-[13px] text-[#8C93A3]">
                  No stories yet. Click &ldquo;New story&rdquo; to write the
                  first campus spotlight.
                </p>
              ) : (
                stories.map((item) => {
                  const selected = !isNew && item.slug === slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => selectExistingStory(item)}
                      className={`flex w-full flex-col gap-1 px-3.5 py-3 text-left transition-colors duration-150 cursor-pointer ${
                        selected ? "bg-[#F4F5F8]" : "hover:bg-[#FAFAFC]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-title text-[13.5px] font-bold text-[#0B0C0E]">
                          {item.title || item.quote}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                            item.status === "published"
                              ? "bg-[#059669]/12 text-[#059669]"
                              : "bg-[#EFEFF2] text-[#6B7280]"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <span className="truncate text-[11.5px] text-[#8C93A3]">
                        {item.builders?.name || item.builders?.handle} ·{" "}
                        {item.campuses?.short || ""}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Main Writing Column */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4 sm:space-y-5">
            {/* Headline + Spotlight Pull-Quote + Collapsible Story Settings */}
            <div className="card-ring rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-6 space-y-4">
              {/* Headline (auto-wrapping textarea so long mobile titles never clip sideways!) */}
              <div className="space-y-2">
                <textarea
                  rows={2}
                  placeholder="Story headline…"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full resize-none bg-transparent font-title text-[21px] sm:text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#0B0C0E] placeholder:text-[#C4C9D4] focus:outline-none"
                />

                {/* Spotlight Quote (16px on mobile prevents iOS Safari auto-zoom) */}
                <div className="space-y-1.5 pt-1">
                  <label className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                    Discover Spotlight Quote *
                  </label>
                  <textarea
                    rows={2}
                    maxLength={140}
                    placeholder="Short punchy quote shown on the Discover carousel…"
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    className="w-full resize-none rounded-xl border border-[#E2E4E9] bg-[#FAFAFC] p-3 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Mobile Collapsible Toggle for Metadata & Card Preview (keeps phone writing clean!) */}
              <button
                type="button"
                onClick={() => setMobileDetailsOpen((prev) => !prev)}
                aria-expanded={mobileDetailsOpen}
                className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#F4F5F8] px-3 py-2.5 text-left text-[12.5px] font-medium text-[#3F4450] md:hidden cursor-pointer"
              >
                <span className="flex min-w-0 items-center gap-2 truncate">
                  <SlidersHorizontal
                    size={15}
                    weight="bold"
                    className="shrink-0 text-[#0B0C0E]"
                  />
                  <span className="truncate">
                    {activeCampusObj?.short || "Campus"} · @
                    {builderHandle || "builder"}
                    {activeProductObj ? ` · ${activeProductObj.name}` : ""}
                  </span>
                </span>
                <CaretDown
                  size={14}
                  weight="bold"
                  className={`shrink-0 text-[#6B7280] transition-transform duration-150 ${
                    mobileDetailsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Metadata Fields + Discover Card Preview (collapsible on mobile, always visible on md+) */}
              <div
                className={`space-y-4 border-t border-[#F0F1F4] pt-4 ${
                  mobileDetailsOpen ? "block" : "hidden md:block"
                }`}
              >
                {/* Campus, Builder Handle, Synced Product */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block space-y-1">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8C93A3]">
                      Campus *
                    </span>
                    <select
                      value={campusSlug}
                      onChange={(e) => {
                        const nextCampus = e.target.value;
                        setCampusSlug(nextCampus);
                        const firstProd = products.find(
                          (p) => p.campusSlug === nextCampus
                        );
                        setProductSlug(firstProd?.slug || "");
                      }}
                      className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                    >
                      {campuses.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.short} — {c.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8C93A3]">
                      Builder Handle *
                    </span>
                    <input
                      type="text"
                      list="studio-builder-handles"
                      placeholder="e.g. ayotheg"
                      value={builderHandle}
                      onChange={(e) =>
                        setBuilderHandle(e.target.value.replace(/^@/, ""))
                      }
                      className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                    />
                    <datalist id="studio-builder-handles">
                      {campusBuilders.map((b) => (
                        <option key={b.handle} value={b.handle}>
                          {b.name} (@{b.handle})
                        </option>
                      ))}
                    </datalist>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8C93A3]">
                      Synced Product
                    </span>
                    <select
                      value={productSlug}
                      onChange={(e) => setProductSlug(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                    >
                      <option value="">None</option>
                      {campusProducts.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* URL Slug + Swatches + Mini Dark Card Preview */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-7 space-y-3">
                    <div className="flex items-center gap-1.5 text-[12px] text-[#8C93A3]">
                      <span className="shrink-0 font-mono">/stories/</span>
                      <input
                        type="text"
                        placeholder="story-url-slug"
                        value={slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setSlug(slugify(e.target.value));
                        }}
                        className="min-w-0 flex-1 rounded-lg border border-[#E8E8EC] bg-[#F7F7F8] px-2.5 py-1.5 font-mono text-[16px] sm:text-[12px] text-[#3F4450] focus:border-[#0B0C0E] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8C93A3]">
                        Card tone:
                      </span>
                      {PORTRAIT_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          aria-label={sw.label}
                          onClick={() => setPortraitBg(sw.hex)}
                          className={`h-6 w-6 rounded-full transition-transform cursor-pointer ${
                            portraitBg === sw.hex
                              ? "ring-2 ring-[#0B0C0E] ring-offset-2 scale-105"
                              : "opacity-75 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>

                    {/* Optional Builder Portrait Upload (defaults to Builder's Google Auth photo) */}
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="card-ring inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-2.5 text-[12px] font-medium text-[#0B0C0E] hover:bg-[#FAFAFC] cursor-pointer">
                        <UploadSimple size={14} weight="bold" />
                        <span>
                          {uploadingPortrait
                            ? "Uploading…"
                            : portraitUrl
                              ? "Replace builder photo"
                              : "Upload builder photo"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif"
                          onChange={handlePortraitUpload}
                          disabled={uploadingPortrait}
                          className="sr-only"
                        />
                      </label>
                      {portraitUrl ? (
                        <button
                          type="button"
                          onClick={() => setPortraitUrl("")}
                          className="text-[11.5px] text-[#6B7280] hover:text-[#0B0C0E] cursor-pointer"
                        >
                          Use Google photo
                        </button>
                      ) : (
                        <span className="text-[11.5px] text-[#8C93A3]">
                          {activeBuilderObj?.avatarUrl
                            ? "Using builder's Google photo"
                            : "Defaults to builder's Google photo"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Mini Live Discover Card Preview */}
                  <div className="md:col-span-5">
                    <div className="relative flex h-[112px] items-end justify-between gap-2.5 overflow-hidden rounded-2xl bg-[#111214] p-3.5 text-white">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none select-none font-glyph font-extrabold leading-none text-white/[0.06] absolute left-2.5 bottom-0 text-[52px]"
                      >
                        {activeCampusObj?.short || "UNI"}
                      </span>
                      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col justify-between">
                        <p className="line-clamp-2 font-title text-[13px] font-bold leading-snug text-white">
                          “{quote || "Your spotlight quote previews here…"}”
                        </p>
                        <span className="truncate text-[11px] text-white/65">
                          @{builderHandle || "builder"} ·{" "}
                          {activeCampusObj?.short || "CAMPUS"}
                        </span>
                      </div>
                      <div
                        className="relative z-10 -mb-3.5 -mr-0.5 flex h-[80px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-t-xl ring-1 ring-white/15"
                        style={{ backgroundColor: portraitBg }}
                      >
                        {effectivePortraitUrl ? (
                          <img
                            src={effectivePortraitUrl}
                            alt={activeBuilderObj?.name || builderHandle}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span className="font-title text-[20px] font-bold text-white/90">
                            {(
                              activeBuilderObj?.initials ||
                              builderHandle.slice(0, 2) ||
                              "UB"
                            ).toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tiptap Rich Story Body Canvas */}
            <TiptapStoryEditor
              storyKey={storyKey}
              value={contentMd}
              onChange={setContentMd}
            />
          </div>
        </div>
      </div>

      {/* Story Nominations (WhatsApp Leads) Modal */}
      {leadsOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/30 backdrop-blur-[1.5px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Builder story nominations"
          onClick={() => setLeadsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[75dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-title text-[18px] font-bold text-[#0B0C0E]">
                  Story Leads ({nominations.length})
                </h2>
                <p className="text-[12.5px] text-[#6B7280]">
                  Builders nominated by students—reach out directly on WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeadsOpen(false)}
                aria-label="Close leads"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] cursor-pointer"
              >
                <X size={17} weight="regular" />
              </button>
            </div>

            {nominations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E2E4E9] px-5 py-10 text-center text-[13.5px] text-[#8C93A3]">
                No story nominations yet. Students can nominate builders from
                their Profile page.
              </div>
            ) : (
              <div className="space-y-3">
                {nominations.map((lead) => {
                  const waUrl = buildWhatsAppLink(
                    lead.whatsapp_number,
                    lead.builder_name
                  );
                  return (
                    <div
                      key={lead.id}
                      className="rounded-2xl border border-[#E8E9EF] bg-[#FAFAFC] p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-title text-[15px] font-bold text-[#0B0C0E]">
                              {lead.builder_name}
                            </p>
                            {lead.builder_handle && (
                              <span className="font-mono text-[11.5px] text-[#8C93A3]">
                                @{lead.builder_handle}
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                                lead.status === "contacted"
                                  ? "bg-[#059669]/12 text-[#059669]"
                                  : lead.status === "archived"
                                    ? "bg-[#EFEFF2] text-[#6B7280]"
                                    : "bg-[#1D4ED8]/10 text-[#1D4ED8]"
                              }`}
                            >
                              {lead.status}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#6B7280]">
                            {lead.campus_name} · {lead.whatsapp_number}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteLead(lead.id)}
                          aria-label="Delete lead"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#C83E4D]/25 bg-[#C83E4D]/[0.08] text-[#C83E4D] hover:bg-[#C83E4D]/15 cursor-pointer"
                        >
                          <Trash size={14} weight="bold" />
                        </button>
                      </div>

                      <p className="text-[13px] leading-relaxed text-[#3F4450]">
                        {lead.reason}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (lead.status === "new") {
                                handleUpdateLead(lead.id, "contacted");
                              }
                            }}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#059669] px-3 text-[12px] font-semibold text-white hover:bg-[#047857]"
                          >
                            <WhatsappLogo size={15} weight="fill" />
                            <span>Chat on WhatsApp</span>
                          </a>
                        ) : (
                          <span />
                        )}

                        {lead.status !== "contacted" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateLead(lead.id, "contacted")}
                            className="rounded-lg px-2.5 py-1 text-[12px] font-medium text-[#525866] hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer"
                          >
                            Mark contacted
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Slide-Up Half-Sheet for Switching Drafts / Published Stories */}
      {mobileStoriesDrawerOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/25 backdrop-blur-[1.5px] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="All stories and drafts"
          onClick={() => setMobileStoriesDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)",
            }}
            className="w-full max-w-lg max-h-[60dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white px-4 pt-3.5 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[#E2E4E9]" />
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="font-title text-[17px] font-bold text-[#0B0C0E]">
                Stories & Drafts ({stories.length})
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={startNewDraft}
                  className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#0B0C0E] px-3 text-[12px] font-medium text-white cursor-pointer"
                >
                  <Plus size={12} weight="bold" />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileStoriesDrawerOpen(false)}
                  aria-label="Close stories drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] cursor-pointer"
                >
                  <X size={17} weight="regular" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#F0F1F4] overflow-hidden rounded-2xl border border-[#EFEFF2]">
              {stories.map((item) => {
                const selected = !isNew && item.slug === slug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => selectExistingStory(item)}
                    className={`flex w-full flex-col gap-1 px-3.5 py-3 text-left ${
                      selected ? "bg-[#F4F5F8]" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-title text-[14px] font-bold text-[#0B0C0E]">
                        {item.title || item.quote}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                          item.status === "published"
                            ? "bg-[#059669]/12 text-[#059669]"
                            : "bg-[#EFEFF2] text-[#6B7280]"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <span className="truncate text-[12px] text-[#8C93A3]">
                      {item.builders?.name || item.builders?.handle} ·{" "}
                      {item.campuses?.short || ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
