"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  MagnifyingGlass,
  ArrowUpRight,
  CheckCircle,
  Plus,
  WarningCircle,
  Buildings,
} from "@phosphor-icons/react";
import { NIGERIAN_UNIVERSITIES } from "@/data/nigerianUniversities";
import { signInWithGoogle } from "@/lib/authClient";

const TYPE_FILTERS = ["All", "Federal", "State", "Private"];

export default function ClaimCampusDirectory({ liveCampuses = [] }) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [claimingShort, setClaimingShort] = useState(null);
  const [claimedShorts, setClaimedShorts] = useState(new Set());
  const [toast, setToast] = useState(null); // { type: "ok" | "err", text, requiresAuth }

  // Manual entry fallback for any university/polytechnic not in the curated list
  const [showManual, setShowManual] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualShort, setManualShort] = useState("");
  const [manualCity, setManualCity] = useState("");
  const [manualState, setManualState] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);

  const liveByKey = useMemo(() => {
    const map = new Map();
    for (const c of liveCampuses) {
      map.set(c.short.toUpperCase(), c);
      map.set(c.slug.toLowerCase(), c);
      map.set(c.name.toLowerCase(), c);
    }
    return map;
  }, [liveCampuses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NIGERIAN_UNIVERSITIES.filter((u) => {
      if (typeFilter !== "All" && u.type !== typeFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.short.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.state.toLowerCase().includes(q)
      );
    });
  }, [query, typeFilter]);

  const handleClaim = async (uni) => {
    setClaimingShort(uni.short);
    setToast(null);
    try {
      const res = await fetch("/api/campuses/claim", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: uni.name,
          short: uni.short,
          city: uni.city,
          state: uni.state,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: data?.error || "Could not submit campus request.",
          requiresAuth: res.status === 401 || Boolean(data?.requiresAuth),
        });
        return;
      }

      setClaimedShorts((prev) => new Set(prev).add(uni.short));
      setToast({
        type: "ok",
        text: data?.alreadyExists
          ? `${uni.short} has already been requested and is awaiting admin approval.`
          : `${uni.short} (${uni.name}) submitted! Our team will approve it shortly.`,
      });
    } catch (err) {
      setToast({
        type: "err",
        text: err?.message || "Something went wrong.",
      });
    } finally {
      setClaimingShort(null);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (manualName.trim().length < 3 || !manualShort.trim()) {
      setToast({
        type: "err",
        text: "Enter both the full school name and short acronym.",
      });
      return;
    }
    setSubmittingManual(true);
    setToast(null);
    try {
      await handleClaim({
        name: manualName.trim(),
        short: manualShort.trim().toUpperCase(),
        city: manualCity.trim() || "Nigeria",
        state: manualState.trim() || "Campus",
      });
      setManualName("");
      setManualShort("");
      setManualCity("");
      setManualState("");
      setShowManual(false);
    } finally {
      setSubmittingManual(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Feedback Banner */}
      {toast && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13.5px] ${
            toast.type === "ok"
              ? "border-[#059669]/25 bg-[#059669]/[0.07] text-[#065F46]"
              : "border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] text-[#9F1239]"
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.type === "ok" ? (
              <CheckCircle size={18} weight="fill" className="shrink-0 text-[#059669]" />
            ) : (
              <WarningCircle size={18} weight="fill" className="shrink-0 text-[#C83E4D]" />
            )}
            <span>{toast.text}</span>
          </span>

          {toast.requiresAuth && (
            <button
              type="button"
              onClick={() => signInWithGoogle("/campuses/claim")}
              className="rounded-xl bg-[#0B0C0E] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#1E2026] cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>
      )}

      {/* Search + Institution Type Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <MagnifyingGlass
            size={16}
            weight="regular"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8C93A3]"
          />
          <input
            type="text"
            placeholder="Search Nigerian universities by name, acronym, or state…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="card-ring h-11 w-full rounded-2xl bg-white pr-3.5 pl-10 text-[16px] sm:text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-2xl bg-[#EFEFF2] p-1">
          {TYPE_FILTERS.map((t) => {
            const active = typeFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`h-9 rounded-xl px-3 text-[12.5px] font-medium transition-colors duration-150 cursor-pointer ${
                  active
                    ? "bg-white text-[#0B0C0E] shadow-2xs"
                    : "text-[#6B7280] hover:text-[#0B0C0E]"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {/* University Directory List */}
      <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-3xl bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="font-title text-[16px] font-bold text-[#0B0C0E]">
              Didn&apos;t find your school?
            </p>
            <p className="text-[13px] text-[#6B7280]">
              Enter it manually below and we&apos;ll add it to UniBuilds.
            </p>
            <button
              type="button"
              onClick={() => {
                setShowManual(true);
                setManualName(query.trim());
              }}
              className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-3.5 text-[13px] font-medium text-white hover:bg-[#1E2026] cursor-pointer"
            >
              <Plus size={14} weight="bold" />
              <span>Add school manually</span>
            </button>
          </div>
        ) : (
          filtered.map((uni) => {
            const liveMatch =
              liveByKey.get(uni.short.toUpperCase()) ||
              liveByKey.get(uni.name.toLowerCase()) ||
              null;
            const isClaimed = claimedShorts.has(uni.short);
            const isBusy = claimingShort === uni.short;

            return (
              <div
                key={uni.short}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-glyph text-[16px] font-extrabold text-[#0B0C0E]">
                      {uni.short}
                    </span>
                    <span className="truncate text-[14px] font-medium text-[#3F4450]">
                      {uni.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#8C93A3]">
                    {uni.city}, {uni.state} · {uni.type}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {liveMatch ? (
                    <Link
                      href={`/campus/${liveMatch.slug}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#059669]/10 px-3 text-[12.5px] font-semibold text-[#065F46] transition-colors duration-150 hover:bg-[#059669]/18"
                    >
                      <CheckCircle size={14} weight="fill" className="text-[#059669]" />
                      <span>Live on UniBuilds</span>
                      <ArrowUpRight size={13} weight="bold" />
                    </Link>
                  ) : isClaimed ? (
                    <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#EFEFF2] px-3 text-[12.5px] font-medium text-[#525866]">
                      <CheckCircle size={14} weight="fill" className="text-[#059669]" />
                      <span>Requested</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleClaim(uni)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-3.5 text-[12.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
                    >
                      <Plus size={13} weight="bold" />
                      <span>{isBusy ? "Claiming…" : "Put on the map"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Manual Fallback Card */}
      <div className="card-ring rounded-3xl bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4F5F8] text-[#0B0C0E]">
              <Buildings size={18} weight="duotone" />
            </span>
            <div>
              <p className="font-title text-[15px] font-bold text-[#0B0C0E]">
                Can&apos;t find your university or polytechnic?
              </p>
              <p className="text-[12.5px] text-[#6B7280]">
                Enter its name manually to request it for your campus.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowManual((v) => !v)}
            className="card-ring h-9 shrink-0 rounded-xl bg-white px-3 text-[12.5px] font-medium text-[#0B0C0E] hover:bg-[#FAFAFC] cursor-pointer"
          >
            {showManual ? "Hide" : "Add manually"}
          </button>
        </div>

        {showManual && (
          <form
            onSubmit={handleManualSubmit}
            className="space-y-3 border-t border-[#F0F1F4] pt-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Full institution name"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] sm:col-span-2 focus:border-[#0B0C0E] focus:outline-none"
              />
              <input
                type="text"
                required
                maxLength={12}
                placeholder="Acronym (e.g. FUTA)"
                value={manualShort}
                onChange={(e) => setManualShort(e.target.value.toUpperCase())}
                className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] font-semibold uppercase text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="City (optional)"
                value={manualCity}
                onChange={(e) => setManualCity(e.target.value)}
                className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
              />
              <input
                type="text"
                placeholder="State (optional)"
                value={manualState}
                onChange={(e) => setManualState(e.target.value)}
                className="h-10 w-full min-w-0 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingManual}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white hover:bg-[#1E2026] disabled:opacity-50 cursor-pointer"
            >
              <Plus size={14} weight="bold" />
              <span>{submittingManual ? "Submitting…" : "Request campus"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
