"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  X,
  PencilLine,
  LockKey,
  CheckCircle,
  WarningCircle,
  ClockCounterClockwise,
  Plus,
  Star,
  Trash,
} from "@phosphor-icons/react";
import SegmentedNav from "@/components/shell/SegmentedNav";
import LogoTile from "@/components/ui/LogoTile";
import Avatar from "@/components/ui/Avatar";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";
import {
  fetchAdminProducts,
  moderateAdminProduct,
  deleteAdminProduct,
  fetchAdminCampuses,
  saveAdminCampus,
  deleteAdminCampus,
  fetchAdminCommunities,
  moderateAdminCommunity,
  deleteAdminCommunity,
  toggleCommunityFooterFeatured,
  fetchAdminBuilders,
  toggleBuilderFeatured,
} from "@/lib/adminProductsClient";
import { signInWithGoogle } from "@/lib/authClient";

const SECTION_TABS = [
  { key: "products", label: "Products" },
  { key: "communities", label: "Communities" },
  { key: "campuses", label: "Universities" },
  { key: "builders", label: "Builders" },
];

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

const CAMPUS_COLORS = [
  "#6D28D9",
  "#1D4ED8",
  "#059669",
  "#991B1B",
  "#B45309",
  "#0B0C0E",
];

export default function AdminModerationQueue() {
  const router = useRouter();
  const [section, setSection] = useState("products"); // "products" | "communities" | "campuses"
  const [statusFilter, setStatusFilter] = useState("pending");
  const [products, setProducts] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [builders, setBuilders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("loading"); // "loading" | "supabase" | "mock" | "unauthorized" | "forbidden"
  const [authMsg, setAuthMsg] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  // Add University quick form state
  const [campusName, setCampusName] = useState("");
  const [campusShort, setCampusShort] = useState("");
  const [campusCity, setCampusCity] = useState("");
  const [campusState, setCampusState] = useState("");
  const [campusTagline, setCampusTagline] = useState("");
  const [campusLandmarks, setCampusLandmarks] = useState("");
  const [campusColor, setCampusColor] = useState("#1D4ED8");
  const [savingCampus, setSavingCampus] = useState(false);
  const [editingLandmarksId, setEditingLandmarksId] = useState(null);
  const [editingLandmarksValue, setEditingLandmarksValue] = useState("");

  const loadQueue = useCallback(async (tab) => {
    setLoading(true);
    try {
      const res = await fetchAdminProducts(tab);
      setMode(res.mode);
      setProducts(res.products);
    } catch (err) {
      if (err?.status === 401) {
        setMode("unauthorized");
        setAuthMsg(err.message);
      } else if (err?.status === 403) {
        setMode("forbidden");
        setAuthMsg(err.message);
      } else {
        setMode("supabase");
        setToast({
          type: "err",
          text: err?.message || "Failed to load queue",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCampuses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminCampuses();
      setMode(res.mode);
      setCampuses(res.campuses);
    } catch (err) {
      if (err?.status === 401) {
        setMode("unauthorized");
        setAuthMsg(err.message);
      } else if (err?.status === 403) {
        setMode("forbidden");
        setAuthMsg(err.message);
      } else {
        setToast({
          type: "err",
          text: err?.message || "Failed to load universities",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCommunities = useCallback(async (tab) => {
    setLoading(true);
    try {
      const res = await fetchAdminCommunities(tab);
      setMode(res.mode);
      setCommunities(res.communities);
    } catch (err) {
      if (err?.status === 401) {
        setMode("unauthorized");
        setAuthMsg(err.message);
      } else if (err?.status === 403) {
        setMode("forbidden");
        setAuthMsg(err.message);
      } else {
        setToast({
          type: "err",
          text: err?.message || "Failed to load communities",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBuilders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminBuilders();
      setMode(res.mode);
      setBuilders(res.builders);
    } catch (err) {
      if (err?.status === 401) {
        setMode("unauthorized");
        setAuthMsg(err.message);
      } else if (err?.status === 403) {
        setMode("forbidden");
        setAuthMsg(err.message);
      } else {
        setToast({
          type: "err",
          text: err?.message || "Failed to load builders",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (toast?.type === "ok") {
      router.refresh();
    }
  }, [toast, router]);

  useEffect(() => {
    if (section === "campuses") {
      loadCampuses();
    } else if (section === "communities") {
      loadCommunities(statusFilter);
    } else if (section === "builders") {
      loadBuilders();
    } else {
      loadQueue(statusFilter);
    }
  }, [section, statusFilter, loadQueue, loadCampuses, loadCommunities, loadBuilders]);

  const handleToggleFeaturedBuilder = async (b) => {
    setBusyId(b.id);
    setToast(null);
    try {
      const next = !b.isFeatured;
      await toggleBuilderFeatured(b.id, next);
      setToast({
        type: "ok",
        text: next
          ? `${b.name} pinned to Homepage "Meet the Builders".`
          : `${b.name} unpinned from homepage spotlight.`,
      });
      await loadBuilders();
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not update builder",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleModerateCommunity = async (comm, nextStatus) => {
    setBusyId(comm.id);
    setToast(null);
    try {
      await moderateAdminCommunity(comm.id, nextStatus);
      setToast({
        type: "ok",
        text:
          nextStatus === "approved"
            ? `${comm.name} approved — now live on ${comm.campuses?.short || "campus"}!`
            : nextStatus === "rejected"
              ? `${comm.name} rejected.`
              : `${comm.name} moved to pending.`,
      });
      await loadCommunities(statusFilter);
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not update community",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCommunity = async (comm) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Permanently delete community "${comm.name}"?`)
    ) {
      return;
    }
    setBusyId(comm.id);
    setToast(null);
    try {
      await deleteAdminCommunity(comm.id);
      setToast({
        type: "ok",
        text: `${comm.name} permanently deleted.`,
      });
      await loadCommunities(statusFilter);
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not delete community",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCampus = async (campus) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Permanently delete ${campus.short} (${campus.name})?\n\nWARNING: This will also delete all products, communities, and stories linked to ${campus.short}.`
      )
    ) {
      return;
    }
    setBusyId(campus.id);
    setToast(null);
    try {
      await deleteAdminCampus(campus.id);
      setToast({
        type: "ok",
        text: `${campus.short} permanently deleted.`,
      });
      await loadCampuses();
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not delete university",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCommunityFooter = async (comm) => {
    setBusyId(comm.id);
    setToast(null);
    try {
      const next = !comm.is_footer_featured;
      await toggleCommunityFooterFeatured(comm.id, next);
      setToast({
        type: "ok",
        text: next
          ? `${comm.name} is now featured in the global Footer as a partner.`
          : `${comm.name} removed from the global Footer (still live on its campus page).`,
      });
      await loadCommunities(statusFilter);
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not update footer feature",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCampus = async (e) => {
    e.preventDefault();
    setToast(null);
    if (campusName.trim().length < 3 || !campusShort.trim()) {
      setToast({
        type: "err",
        text: "Enter the university full name and short acronym (e.g. Babcock University, BU).",
      });
      return;
    }
    setSavingCampus(true);
    try {
      await saveAdminCampus({
        name: campusName.trim(),
        short: campusShort.trim().toUpperCase(),
        city: campusCity.trim(),
        state: campusState.trim(),
        tagline: campusTagline.trim(),
        landmarks: campusLandmarks.trim(),
        color: campusColor,
        isApproved: true,
      });
      setToast({
        type: "ok",
        text: `${campusShort.trim().toUpperCase()} added and live on UniBuilds!`,
      });
      setCampusName("");
      setCampusShort("");
      setCampusCity("");
      setCampusState("");
      setCampusTagline("");
      setCampusLandmarks("");
      await loadCampuses();
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not add university",
      });
    } finally {
      setSavingCampus(false);
    }
  };

  const handleSaveLandmarks = async (campus) => {
    setBusyId(campus.id);
    setToast(null);
    try {
      await saveAdminCampus({
        id: campus.id,
        landmarks: editingLandmarksValue,
      });
      setToast({
        type: "ok",
        text: `Updated landmarks for ${campus.short}.`,
      });
      setEditingLandmarksId(null);
      setEditingLandmarksValue("");
      await loadCampuses();
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not save landmarks",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCampus = async (campus, nextApproved) => {
    setBusyId(campus.id);
    setToast(null);
    try {
      await saveAdminCampus({ id: campus.id, isApproved: nextApproved });
      setToast({
        type: "ok",
        text: nextApproved
          ? `${campus.short} is now live at /campus/${campus.slug}!`
          : `${campus.short} hidden from public directory.`,
      });
      await loadCampuses();
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not update university",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Permanently delete "${product.name}"? This cannot be undone.`)
    ) {
      return;
    }
    setBusyId(product.id);
    setToast(null);
    try {
      await deleteAdminProduct(product.id);
      setToast({
        type: "ok",
        text: `${product.name} permanently deleted.`,
      });
      await loadQueue(statusFilter);
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not delete product",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleModerate = async (product, nextStatus) => {
    setBusyId(product.id);
    setToast(null);
    try {
      await moderateAdminProduct(product.id, nextStatus);
      const campusShort = product.campuses?.short || "the directory";
      setToast({
        type: "ok",
        text:
          nextStatus === "approved"
            ? `${product.name} approved — now live on ${campusShort}!`
            : nextStatus === "rejected"
              ? `${product.name} moved to rejected.`
              : `${product.name} moved back to pending.`,
      });
      await loadQueue(statusFilter);
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Could not update status",
      });
    } finally {
      setBusyId(null);
    }
  };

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
                ? "Admin Sign-In Required"
                : "Admin Access Only"}
            </h1>
            <p className="text-[13.5px] text-[#6B7280] leading-relaxed">
              {mode === "unauthorized"
                ? "Sign in with your Google account to review submitted products."
                : authMsg ||
                  "Your account needs role = 'admin' in Supabase public.builders to moderate products."}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            {mode === "unauthorized" && (
              <button
                type="button"
                onClick={() => signInWithGoogle("/admin")}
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

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#0B0C0E] pb-16">
      {/* Sticky Admin Header */}
      <header className="sticky top-0 z-30 h-14 border-b border-[#E8E8EC] bg-white/92 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/discover"
              aria-label="Back to Discover"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#525866] hover:bg-[#EFEFF2] hover:text-[#0B0C0E]"
            >
              <ArrowLeft size={18} weight="regular" />
            </Link>
            <UniBuildsLogo className="block h-5 w-auto text-[#0B0C0E]" animate={false} />
            <span className="rounded-full bg-[#0B0C0E] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-white">
              Admin
            </span>
          </div>

          <Link
            href="/admin/stories"
            className="card-ring inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-medium text-[#0B0C0E] hover:bg-[#FAFAFC]"
          >
            <PencilLine size={15} weight="duotone" />
            <span className="hidden sm:inline">Editorial Studio</span>
            <span className="sm:hidden">Stories</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-5 px-4 pt-6 sm:px-6">
        {/* Top Section Switch: Products | Universities */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-title text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#0B0C0E]">
              {section === "campuses"
                ? "Universities"
                : section === "communities"
                  ? "Campus communities"
                  : section === "builders"
                    ? "Featured builders"
                    : "Product submissions"}
            </h1>
            <p className="mt-0.5 text-[13.5px] text-[#6B7280]">
              {section === "campuses"
                ? "Add new schools (like Babcock, UNIBEN, UNILORIN) or approve student campus requests."
                : section === "communities"
                  ? "Verify and approve student tech clubs, GDG chapters, and campus hubs."
                  : section === "builders"
                    ? "Pin top builders to the Homepage spotlight (max 8 shown; auto-fills by upvotes)."
                    : "Approve live campus products to publish them to the directory & leaderboard."}
            </p>
          </div>

          <SegmentedNav
            items={SECTION_TABS}
            activeKey={section}
            onChange={(next) => {
              setToast(null);
              setSection(next);
            }}
            ariaLabel="Admin section"
          />
        </div>

        {/* Status Tabs (for Products & Communities) */}
        {(section === "products" || section === "communities") && (
          <div>
            <SegmentedNav
              items={STATUS_TABS}
              activeKey={statusFilter}
              onChange={setStatusFilter}
              ariaLabel="Filter submissions by status"
            />
          </div>
        )}

        {/* Feedback Toast */}
        {toast && (
          <div
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-[13.5px] ${
              toast.type === "ok"
                ? "border-[#059669]/25 bg-[#059669]/[0.07] text-[#065F46]"
                : "border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] text-[#9F1239]"
            }`}
          >
            {toast.type === "ok" ? (
              <CheckCircle size={18} weight="fill" className="shrink-0 text-[#059669]" />
            ) : (
              <WarningCircle size={18} weight="fill" className="shrink-0 text-[#C83E4D]" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* Campuses Section: Add University Form + All Campuses List */}
        {section === "builders" ? (
          loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="card-ring h-20 animate-pulse rounded-3xl bg-white"
                />
              ))}
            </div>
          ) : builders.length === 0 ? (
            <div className="card-ring rounded-3xl bg-white px-6 py-14 text-center space-y-1.5">
              <p className="font-title text-[17px] font-bold text-[#0B0C0E]">
                No registered builders yet
              </p>
              <p className="text-[13.5px] text-[#6B7280]">
                Builders appear here as soon as students sign in and ship products.
              </p>
            </div>
          ) : (
            <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-3xl bg-white">
              {builders.map((b) => {
                const isBusy = busyId === b.id;
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        src={b.avatarUrl}
                        name={b.name}
                        initials={b.initials}
                        bg={b.avatarBg}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/builder/${b.handle}`}
                            className="truncate font-title text-[15px] font-bold text-[#0B0C0E] hover:text-[#1D4ED8]"
                          >
                            {b.name}
                          </Link>
                          <span className="font-mono text-[11.5px] text-[#8C93A3]">
                            @{b.handle}
                          </span>
                          {b.campusShort && (
                            <span className="rounded-full bg-[#EFEFF2] px-2 py-0.5 text-[10.5px] font-medium text-[#525866]">
                              {b.campusShort}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#6B7280]">
                          {b.productCount} live{" "}
                          {b.productCount === 1 ? "product" : "products"} ·{" "}
                          {b.upvotes} upvotes
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleFeaturedBuilder(b)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer ${
                        b.isFeatured
                          ? "bg-[#0B0C0E] text-white hover:bg-[#1E2026]"
                          : "card-ring bg-white text-[#3F4450] hover:bg-[#FAFAFC] hover:text-[#0B0C0E]"
                      }`}
                    >
                      <Star
                        size={14}
                        weight={b.isFeatured ? "fill" : "regular"}
                        className={b.isFeatured ? "text-[#FBBF24]" : ""}
                      />
                      <span>{b.isFeatured ? "Featured" : "Feature"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : section === "campuses" ? (
          <div className="space-y-5">
            <form
              onSubmit={handleCreateCampus}
              className="card-ring rounded-3xl bg-white p-5 space-y-4"
            >
              <p className="font-title text-[16px] font-bold text-[#0B0C0E]">
                Add a new university
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Full name (e.g. Babcock University)"
                  value={campusName}
                  onChange={(e) => setCampusName(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] sm:col-span-2 focus:border-[#0B0C0E] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  maxLength={12}
                  placeholder="Short (e.g. BU)"
                  value={campusShort}
                  onChange={(e) => setCampusShort(e.target.value.toUpperCase())}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] font-semibold uppercase text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="City (e.g. Ilishan-Remo)"
                  value={campusCity}
                  onChange={(e) => setCampusCity(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="State (e.g. Ogun)"
                  value={campusState}
                  onChange={(e) => setCampusState(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Motto / tagline (optional)"
                  value={campusTagline}
                  onChange={(e) => setCampusTagline(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                />
              </div>

              <input
                type="text"
                placeholder="Campus landmarks / tags (optional, comma-separated: e.g. Obanla, South Gate, North Gate)"
                value={campusLandmarks}
                onChange={(e) => setCampusLandmarks(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8C93A3]">
                    Dot color:
                  </span>
                  {CAMPUS_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCampusColor(hex)}
                      aria-label={`Select color ${hex}`}
                      className={`h-5 w-5 rounded-full cursor-pointer ${
                        campusColor === hex
                          ? "ring-2 ring-[#0B0C0E] ring-offset-2"
                          : "opacity-75 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={savingCampus}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13px] font-medium text-white hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={14} weight="bold" />
                  <span>{savingCampus ? "Adding…" : "Add University"}</span>
                </button>
              </div>
            </form>

            {/* Campus Directory List */}
            <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-3xl bg-white">
              {campuses.map((c) => {
                const isBusy = busyId === c.id;
                const isEditingTags = editingLandmarksId === c.id;
                return (
                  <div
                    key={c.id || c.slug}
                    className="space-y-3 px-4 py-3.5 sm:px-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: c.color || "#0B0C0E" }}
                          />
                          <span className="font-glyph text-[15px] font-extrabold text-[#0B0C0E]">
                            {c.short}
                          </span>
                          <span className="truncate text-[13.5px] font-medium text-[#3F4450]">
                            {c.name}
                          </span>
                          {!c.is_approved && (
                            <span className="rounded-full bg-[#1D4ED8]/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-[#1D4ED8]">
                              Pending
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#8C93A3]">
                          /campus/{c.slug} · {c.city}, {c.state}
                          {Array.isArray(c.landmarks) && c.landmarks.length > 0
                            ? ` · ${c.landmarks.join(", ")}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditingTags) {
                              setEditingLandmarksId(null);
                              setEditingLandmarksValue("");
                            } else {
                              setEditingLandmarksId(c.id);
                              setEditingLandmarksValue(
                                Array.isArray(c.landmarks)
                                  ? c.landmarks.join(", ")
                                  : ""
                              );
                            }
                          }}
                          className="card-ring inline-flex h-8 items-center rounded-xl bg-white px-2.5 text-[12px] font-medium text-[#525866] hover:bg-[#FAFAFC] hover:text-[#0B0C0E] cursor-pointer"
                        >
                          {isEditingTags ? "Cancel" : "Tags"}
                        </button>

                        {c.is_approved ? (
                          <Link
                            href={`/campus/${c.slug}`}
                            className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#F4F5F8] px-3 text-[12px] font-medium text-[#3F4450] hover:text-[#0B0C0E]"
                          >
                            <span>View</span>
                            <ArrowUpRight size={13} weight="bold" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleCampus(c, true)}
                            className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#059669] px-3 text-[12px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
                          >
                            <Check size={13} weight="bold" />
                            <span>{isBusy ? "Approving…" : "Approve"}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteCampus(c)}
                          aria-label={`Delete ${c.short}`}
                          title={`Delete ${c.short}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.08] text-[#C83E4D] transition-colors duration-150 hover:bg-[#C83E4D]/15 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash size={14} weight="bold" />
                        </button>
                      </div>
                    </div>

                    {isEditingTags && (
                      <div className="flex flex-col gap-2 rounded-2xl bg-[#F7F7F8] p-3 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          placeholder="Comma-separated tags (e.g. Obanla, South Gate, North Gate)"
                          value={editingLandmarksValue}
                          onChange={(e) =>
                            setEditingLandmarksValue(e.target.value)
                          }
                          className="h-9 w-full min-w-0 flex-1 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveLandmarks(c)}
                          className="h-9 shrink-0 rounded-xl bg-[#0B0C0E] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
                        >
                          {isBusy ? "Saving…" : "Save tags"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : section === "communities" ? (
          loading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="card-ring h-24 animate-pulse rounded-3xl bg-white"
                />
              ))}
            </div>
          ) : communities.length === 0 ? (
            <div className="card-ring rounded-3xl bg-white px-6 py-14 text-center space-y-1.5">
              <p className="font-title text-[17px] font-bold text-[#0B0C0E]">
                No {statusFilter === "all" ? "" : statusFilter} communities
              </p>
              <p className="text-[13.5px] text-[#6B7280]">
                Community leads can submit their club link at /submit?type=community.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {communities.map((comm) => {
                const isBusy = busyId === comm.id;
                return (
                  <article
                    key={comm.id}
                    className="card-ring rounded-3xl bg-white p-4 sm:p-5 space-y-3.5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-title text-[16px] font-bold text-[#0B0C0E]">
                            {comm.name}
                          </h2>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${
                              comm.status === "approved"
                                ? "bg-[#059669]/12 text-[#059669]"
                                : comm.status === "rejected"
                                  ? "bg-[#C83E4D]/12 text-[#C83E4D]"
                                  : "bg-[#1D4ED8]/10 text-[#1D4ED8]"
                            }`}
                          >
                            {comm.status}
                          </span>
                        </div>
                        <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-[#6B7280]">
                          <strong className="shrink-0 font-semibold text-[#3F4450]">
                            {comm.campuses?.short || "CAMPUS"}
                          </strong>
                          <span className="shrink-0">·</span>
                          <span className="min-w-0 truncate font-mono text-[11.5px] text-[#8C93A3]">
                            {comm.url}
                          </span>
                        </p>
                      </div>

                      <a
                        href={comm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="card-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FAFAFC] px-3 text-[12.5px] font-medium text-[#0B0C0E] hover:bg-[#EFEFF2]"
                      >
                        <span>Open link</span>
                        <ArrowUpRight size={14} weight="bold" />
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F1F4] pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteCommunity(comm)}
                          aria-label={`Delete ${comm.name}`}
                          title="Permanently delete community"
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.08] px-3 text-[12.5px] font-medium text-[#C83E4D] transition-colors duration-150 hover:bg-[#C83E4D]/15 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash size={14} weight="bold" />
                          <span>Delete</span>
                        </button>

                        {comm.status === "approved" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleCommunityFooter(comm)}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer ${
                              comm.is_footer_featured
                                ? "bg-[#0B0C0E] text-white hover:bg-[#1E2026]"
                                : "card-ring bg-white text-[#3F4450] hover:bg-[#FAFAFC] hover:text-[#0B0C0E]"
                            }`}
                          >
                            <Star
                              size={14}
                              weight={comm.is_footer_featured ? "fill" : "regular"}
                              className={comm.is_footer_featured ? "text-[#FBBF24]" : ""}
                            />
                            <span>
                              {comm.is_footer_featured
                                ? "In Footer"
                                : "Feature in Footer"}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {comm.status !== "rejected" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleModerateCommunity(comm, "rejected")
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C83E4D]/25 bg-white px-3.5 text-[13px] font-medium text-[#C83E4D] hover:bg-[#C83E4D]/[0.06] disabled:opacity-50 cursor-pointer"
                          >
                            <X size={14} weight="bold" />
                            <span>Reject</span>
                          </button>
                        )}
                        {comm.status !== "approved" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleModerateCommunity(comm, "approved")
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#059669] px-4 text-[13px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
                          >
                            <Check size={14} weight="bold" />
                            <span>{isBusy ? "Updating…" : "Approve & Publish"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : /* Queue List */
        loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="card-ring h-32 animate-pulse rounded-3xl bg-white"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="card-ring rounded-3xl bg-white px-6 py-14 text-center space-y-1.5">
            <p className="font-title text-[17px] font-bold text-[#0B0C0E]">
              No {statusFilter === "all" ? "" : statusFilter} submissions
            </p>
            <p className="text-[13.5px] text-[#6B7280]">
              {statusFilter === "pending"
                ? "You’re all caught up! New student submissions will appear here."
                : "Switch tabs above to view other submissions."}
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {products.map((product) => {
              const isBusy = busyId === product.id;
              const campusShort = product.campuses?.short || "CAMPUS";
              const categoryLabel =
                product.category.charAt(0).toUpperCase() +
                product.category.slice(1);

              return (
                <article
                  key={product.id}
                  className="card-ring rounded-3xl bg-white p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    {/* Left: Logo + Metadata */}
                    <div className="flex min-w-0 items-start gap-3.5">
                      <LogoTile
                        logo={product.logo_url}
                        name={product.name}
                        category={product.category}
                        darkLogoWell={product.dark_logo_well}
                        size="lg"
                        className="!rounded-[30%]"
                      />

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-title text-[17px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                            {product.name}
                          </h2>

                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${
                              product.status === "approved"
                                ? "bg-[#059669]/12 text-[#059669]"
                                : product.status === "rejected"
                                  ? "bg-[#C83E4D]/12 text-[#C83E4D]"
                                  : "bg-[#1D4ED8]/10 text-[#1D4ED8]"
                            }`}
                          >
                            {product.status}
                          </span>

                          {product.campuses?.is_approved === false && (
                            <span className="rounded-full bg-[#B45309]/12 px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-[#B45309]">
                              New Campus
                            </span>
                          )}
                        </div>

                        <p className="text-[13.5px] text-[#3F4450]">
                          {product.tagline}
                        </p>

                        <p className="text-[12px] text-[#8C93A3]">
                          <strong className="font-semibold text-[#525866]">
                            {campusShort}
                          </strong>{" "}
                          · {categoryLabel} · by{" "}
                          <span className="text-[#525866]">
                            {product.builders?.name || "Student"}
                          </span>{" "}
                          {product.builders?.handle && (
                            <span className="font-mono">
                              (@{product.builders.handle})
                            </span>
                          )}
                        </p>

                        {product.description && (
                          <p className="pt-1 text-[13px] leading-relaxed text-[#6B7280]">
                            {product.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Test Live Link */}
                    {product.live_url && (
                      <a
                        href={product.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="card-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FAFAFC] px-3 text-[12.5px] font-medium text-[#0B0C0E] hover:bg-[#EFEFF2]"
                      >
                        <span>Test link</span>
                        <ArrowUpRight size={14} weight="bold" />
                      </a>
                    )}
                  </div>

                  {/* Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F1F4] pt-3.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteProduct(product)}
                      aria-label={`Delete ${product.name}`}
                      title="Permanently delete product"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.08] px-3 text-[12.5px] font-medium text-[#C83E4D] transition-colors duration-150 hover:bg-[#C83E4D]/15 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash size={14} weight="bold" />
                      <span>Delete</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {product.status !== "pending" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleModerate(product, "pending")}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#EFEFF2] px-3 text-[12.5px] font-medium text-[#3F4450] hover:text-[#0B0C0E] disabled:opacity-50 cursor-pointer"
                        >
                          <ClockCounterClockwise size={14} weight="regular" />
                          <span>Move to pending</span>
                        </button>
                      )}

                      {product.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleModerate(product, "rejected")}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C83E4D]/25 bg-white px-3.5 text-[13px] font-medium text-[#C83E4D] hover:bg-[#C83E4D]/[0.06] disabled:opacity-50 cursor-pointer"
                        >
                          <X size={14} weight="bold" />
                          <span>Reject</span>
                        </button>
                      )}

                      {product.status !== "approved" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleModerate(product, "approved")}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#059669] px-4 text-[13px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
                        >
                          <Check size={14} weight="bold" />
                          <span>{isBusy ? "Updating…" : "Approve & Publish"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
