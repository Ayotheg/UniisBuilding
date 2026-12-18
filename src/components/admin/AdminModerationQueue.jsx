"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
} from "@phosphor-icons/react";
import SegmentedNav from "@/components/shell/SegmentedNav";
import LogoTile from "@/components/ui/LogoTile";
import {
  fetchAdminProducts,
  moderateAdminProduct,
} from "@/lib/adminProductsClient";
import { signInWithGoogle } from "@/lib/authClient";

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

export default function AdminModerationQueue() {
  const [statusFilter, setStatusFilter] = useState("pending");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("loading"); // "loading" | "supabase" | "mock" | "unauthorized" | "forbidden"
  const [authMsg, setAuthMsg] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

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

  useEffect(() => {
    loadQueue(statusFilter);
  }, [statusFilter, loadQueue]);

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
            <span className="font-title text-[17px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
              UniBuilds.
            </span>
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
        {/* Heading + Status Filter Tabs */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-title text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#0B0C0E]">
              Product submissions
            </h1>
            <p className="mt-0.5 text-[13.5px] text-[#6B7280]">
              Approve live campus products to publish them to the directory &
              leaderboard.
            </p>
          </div>

          <SegmentedNav
            items={STATUS_TABS}
            activeKey={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter submissions by status"
          />
        </div>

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

        {/* Queue List */}
        {loading ? (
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
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#F0F1F4] pt-3.5">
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
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
