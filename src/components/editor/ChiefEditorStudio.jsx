"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Plus,
  FloppyDisk,
  PaperPlaneTilt,
  CheckCircle,
  WarningCircle,
  LockKey,
} from "@phosphor-icons/react";
import TiptapStoryEditor, {
  computeReadTime,
} from "@/components/editor/TiptapStoryEditor";
import {
  fetchEditorStories,
  saveEditorStory,
} from "@/lib/storiesAdminClient";
import { signInWithGoogle } from "@/lib/authClient";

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
  const [stories, setStories] = useState([]);
  const [mode, setMode] = useState("loading"); // "loading" | "supabase" | "mock" | "unauthorized" | "forbidden"
  const [authErrorMsg, setAuthErrorMsg] = useState("");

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

  useEffect(() => {
    loadStories();
  }, []);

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
    setStatus("draft");
    setContentMd("");
    setFeedback(null);
    setStoryKey(`new-${Date.now()}`);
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
    setStatus(item.status || "draft");
    setContentMd(item.content_md || "");
    setFeedback(null);
    setStoryKey(`story-${item.slug}`);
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
      setFeedback({
        type: "err",
        text: "Headline/slug, spotlight pull-quote, campus, and builder handle are required.",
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
      setFeedback({
        type: "ok",
        text:
          targetStatus === "published"
            ? "Story published — now live on Discover and /stories/" + finalSlug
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

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#0B0C0E] pb-20">
      {/* Top Studio Action Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E8E8EC] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/discover"
              aria-label="Back to Discover"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#525866] hover:bg-[#EFEFF2] hover:text-[#0B0C0E]"
            >
              <ArrowLeft size={17} weight="regular" />
            </Link>
            <span className="font-title text-[16px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
              UniBuilds.
            </span>
            <span className="rounded-full bg-[#EFEFF2] px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#525866]">
              Editorial Studio
            </span>
            {mode === "mock" && (
              <span className="hidden sm:inline-flex rounded-full bg-[#1D4ED8]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#1D4ED8]">
                Local Preview
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isNew && slug && status === "published" && (
              <Link
                href={`/stories/${slug}`}
                target="_blank"
                className="hidden sm:inline-flex h-9 items-center gap-1 rounded-xl px-3 text-[13px] font-medium text-[#525866] hover:bg-[#EFEFF2] hover:text-[#0B0C0E]"
              >
                <span>View live</span>
                <ArrowUpRight size={14} weight="regular" />
              </Link>
            )}

            <button
              type="button"
              disabled={Boolean(savingAction)}
              onClick={() => handleSave("draft")}
              className="card-ring inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[13px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#FAFAFC] disabled:opacity-50 cursor-pointer"
            >
              <FloppyDisk size={15} weight="regular" />
              <span>
                {savingAction === "draft" ? "Saving…" : "Save draft"}
              </span>
            </button>

            <button
              type="button"
              disabled={Boolean(savingAction)}
              onClick={() => handleSave("published")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
            >
              <PaperPlaneTilt size={15} weight="fill" />
              <span>
                {savingAction === "published" ? "Publishing…" : "Publish"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        {feedback && (
          <div
            className={`mb-5 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-[13.5px] ${
              feedback.type === "ok"
                ? "border-[#059669]/25 bg-[#059669]/[0.07] text-[#065F46]"
                : "border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] text-[#9F1239]"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle size={18} weight="fill" className="shrink-0 text-[#059669]" />
            ) : (
              <WarningCircle size={18} weight="fill" className="shrink-0 text-[#C83E4D]" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Rail: Stories & Drafts List */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-3">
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

          {/* Main Column: Metadata + Spotlight Card Preview + Tiptap Editor */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            {/* Article Headline & Slug Card */}
            <div className="card-ring rounded-3xl bg-white p-5 sm:p-6 space-y-4">
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Story headline (e.g. How Ayoola mapped every FUTA lecture hall…)"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full bg-transparent font-title text-[22px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#0B0C0E] placeholder:text-[#C4C9D4] focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#8C93A3]">
                  <span className="font-mono">/stories/</span>
                  <input
                    type="text"
                    placeholder="story-url-slug"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugify(e.target.value));
                    }}
                    className="min-w-[180px] flex-1 rounded-lg border border-transparent bg-[#F7F7F8] px-2 py-0.5 font-mono text-[12px] text-[#3F4450] focus:border-[#E2E4E9] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Spotlight Pull-Quote + Live Mini Preview */}
              <div className="grid grid-cols-1 gap-4 border-t border-[#F0F1F4] pt-4 md:grid-cols-12">
                <div className="md:col-span-7 space-y-2">
                  <label className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
                    Discover Spotlight Quote (shown in top carousel) *
                  </label>
                  <textarea
                    rows={2}
                    maxLength={140}
                    placeholder="e.g. Built Maps By FUTA so freshers never miss a 7am lab."
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    className="w-full resize-none rounded-xl border border-[#E2E4E9] bg-white p-3 text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                  />

                  {/* Portrait Swatch Picker */}
                  <div className="flex items-center gap-2 pt-1">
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
                        className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                          portraitBg === sw.hex
                            ? "ring-2 ring-[#0B0C0E] ring-offset-2 scale-110"
                            : "opacity-75 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Mini Live Discover Card Preview */}
                <div className="md:col-span-5">
                  <div className="relative flex h-[116px] flex-col justify-between overflow-hidden rounded-2xl bg-[#111214] p-3.5 text-white">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none select-none font-glyph font-extrabold leading-none text-white/[0.06] absolute right-2 -bottom-2 text-[58px]"
                    >
                      {activeCampusObj?.short || "UNI"}
                    </span>
                    <p className="line-clamp-2 font-title text-[13.5px] font-bold leading-snug text-white">
                      “{quote || "Your spotlight quote previews here…" }”
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-white/65">
                      <span>
                        @{builderHandle || "builder"} ·{" "}
                        {activeCampusObj?.short || "CAMPUS"}
                      </span>
                      <span
                        className="h-5 w-5 rounded-md ring-1 ring-white/20"
                        style={{ backgroundColor: portraitBg }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Relational Links: Campus, Builder Handle, Featured Product */}
              <div className="grid grid-cols-1 gap-3 border-t border-[#F0F1F4] pt-4 sm:grid-cols-3">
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
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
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
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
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
                    Synced Product (Optional)
                  </span>
                  <select
                    value={productSlug}
                    onChange={(e) => setProductSlug(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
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
    </div>
  );
}
