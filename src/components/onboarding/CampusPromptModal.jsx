"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, X, Buildings } from "@phosphor-icons/react";
import { CAMPUSES } from "@/data/campuses";
import {
  useUserProfile,
  saveUserCampus,
  isCampusPromptDismissedThisSession,
  dismissCampusPromptForSession,
} from "@/lib/userProfileStore";

export default function CampusPromptModal() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, authenticated, hydrated } = useUserProfile();
  const [open, setOpen] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customSchool, setCustomSchool] = useState("");
  const [savedLabel, setSavedLabel] = useState(null);

  useEffect(() => {
    if (!hydrated || !authenticated) return;
    // Never prompt if school is already captured or dismissed this session
    if (profile.campusSlug || profile.customCampusRequest) return;
    if (isCampusPromptDismissedThisSession()) return;

    let triggered = false;
    const triggerOnce = () => {
      if (triggered) return;
      triggered = true;
      setOpen(true);
    };

    // Trigger immediately once the user scrolls past #leaderboard (when #submit enters viewport)
    const afterLeaderboardEl = document.getElementById("submit");
    const leaderboardEl = document.getElementById("leaderboard");

    let observer = null;
    let inViewAfterLeaderboard = false;

    if (afterLeaderboardEl && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          inViewAfterLeaderboard = entry.isIntersecting;
          if (entry.isIntersecting && window.scrollY > 60) {
            triggerOnce();
          }
        },
        { threshold: 0.15 }
      );
      observer.observe(afterLeaderboardEl);
    }

    const onScroll = () => {
      if (triggered) return;
      if (afterLeaderboardEl) {
        if (inViewAfterLeaderboard && window.scrollY > 60) {
          triggerOnce();
          return;
        }
        if (leaderboardEl) {
          const rect = leaderboardEl.getBoundingClientRect();
          if (rect.bottom <= window.innerHeight * 0.8 && window.scrollY > 60) {
            triggerOnce();
          }
        }
      } else if (window.scrollY >= 340) {
        triggerOnce();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [hydrated, pathname, profile.campusSlug, profile.customCampusRequest]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        dismissCampusPromptForSession();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!open) return null;

  const handleDismiss = () => {
    dismissCampusPromptForSession();
    setOpen(false);
  };

  const handleSelectCampus = async (campus) => {
    setSavedLabel(campus.short);
    await saveUserCampus(campus.slug, null);
    router.refresh();
    setTimeout(() => {
      setOpen(false);
    }, 700);
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    const trimmed = customSchool.trim();
    if (!trimmed) return;
    setSavedLabel(trimmed);
    await saveUserCampus(null, trimmed);
    router.refresh();
    setTimeout(() => {
      setOpen(false);
    }, 700);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/25 p-3 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="campus-prompt-title"
      onClick={handleDismiss}
    >
      <div
        className="card-ring w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {savedLabel ? (
          <div className="flex items-center gap-3 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#059669]/12 text-[#059669]">
              <Check size={18} weight="bold" />
            </span>
            <div>
              <p className="font-title text-[16px] font-bold text-[#0B0C0E]">
                Saved {savedLabel} to your profile
              </p>
              <p className="text-[12.5px] text-[#6B7280]">
                You can update this anytime in My Profile.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Minimal Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-[#8C93A3]">
                  Your campus
                </p>
                <h2
                  id="campus-prompt-title"
                  className="font-title text-[19px] font-bold tracking-[-0.025em] text-[#0B0C0E] leading-snug"
                >
                  Which university are you from?
                </h2>
              </div>

              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Skip for now"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#8C93A3] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer"
              >
                <X size={17} weight="regular" />
              </button>
            </div>

            <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
              One tap—we’ll save it to your profile so you see tools built on
              your campus.
            </p>

            {/* 1-Tap Campus Grid */}
            {!showCustomInput ? (
              <>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {CAMPUSES.map((campus) => (
                    <button
                      key={campus.slug}
                      type="button"
                      onClick={() => handleSelectCampus(campus)}
                      className="group flex items-center justify-between rounded-xl border border-[#E8E8EC] bg-white px-3 py-2.5 text-left transition-all duration-150 hover:border-[#0B0C0E] hover:bg-[#FAFAFC] cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: campus.color }}
                            aria-hidden="true"
                          />
                          <span className="font-glyph text-[14px] font-extrabold tracking-[-0.02em] text-[#0B0C0E]">
                            {campus.short}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-[#8C93A3]">
                          {campus.city}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-3.5 flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(true)}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#3F4450] transition-colors duration-150 hover:text-[#0B0C0E] cursor-pointer"
                  >
                    <Buildings size={14} weight="regular" />
                    <span>My school isn’t listed</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="text-[12.5px] text-[#8C93A3] transition-colors duration-150 hover:text-[#525866] cursor-pointer"
                  >
                    Not now
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleCustomSubmit} className="mt-4 space-y-3">
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g. UNIBEN, ABU Zaria, UNILORIN..."
                  value={customSchool}
                  onChange={(e) => setCustomSchool(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 text-[14px] text-[#0B0C0E] placeholder:text-[#9CA3AF] focus:border-[#0B0C0E] focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(false)}
                    className="h-9 rounded-xl px-3 text-[13px] font-medium text-[#6B7280] hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={!customSchool.trim()}
                    className="h-9 rounded-xl bg-[#0B0C0E] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] disabled:opacity-40 cursor-pointer"
                  >
                    Save school
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
