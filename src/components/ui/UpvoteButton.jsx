"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowFatUp } from "@phosphor-icons/react";
import { fetchUserProfile, useUserProfile } from "@/lib/userProfileStore";
import { signInWithGoogle } from "@/lib/authClient";
import {
  friendlyErrorMessage,
  isBrowserOffline,
  showToast,
} from "@/lib/toast";

const UPVOTE_SYNC_EVENT = "unibuilds:upvote-synced";

export default function UpvoteButton({
  initialCount,
  productSlug = null,
  productName = "product",
  compact = false,
}) {
  const router = useRouter();
  const { profile, authenticated } = useUserProfile();
  const serverInitiallyUpvoted = Boolean(
    authenticated &&
      productSlug &&
      profile?.upvotedProductSlugs?.includes(productSlug)
  );

  const [override, setOverride] = useState(null);
  const [pending, setPending] = useState(false);
  const [popKey, setPopKey] = useState(0);

  // Keep sibling UpvoteButtons for the same product instantaneously synced
  useEffect(() => {
    if (!productSlug) return;
    const onSynced = (e) => {
      if (e.detail?.slug === productSlug) {
        setOverride({
          upvoted: Boolean(e.detail.upvoted),
          count: e.detail.count,
        });
      }
    };
    window.addEventListener(UPVOTE_SYNC_EVENT, onSynced);
    return () => window.removeEventListener(UPVOTE_SYNC_EVENT, onSynced);
  }, [productSlug]);

  const upvoted = override ? override.upvoted : serverInitiallyUpvoted;
  const count = override ? override.count : initialCount;

  const broadcastSync = (nextUpvoted, nextCount) => {
    if (typeof window === "undefined" || !productSlug) return;
    window.dispatchEvent(
      new CustomEvent(UPVOTE_SYNC_EVENT, {
        detail: { slug: productSlug, upvoted: nextUpvoted, count: nextCount },
      })
    );
  };

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (pending || !productSlug) return;

    if (isBrowserOffline()) {
      showToast("You're offline", "error");
      return;
    }

    // Require real sign-in instead of applying a fake local upvote
    if (!authenticated) {
      try {
        await signInWithGoogle(
          typeof window !== "undefined" ? window.location.pathname : "/discover"
        );
      } catch {
        // Ignore
      }
      return;
    }

    const nextUpvoted = !upvoted;
    const optimisticCount = Math.max(0, count + (nextUpvoted ? 1 : -1));
    const previousOverride = override;
    setOverride({ upvoted: nextUpvoted, count: optimisticCount });
    broadcastSync(nextUpvoted, optimisticCount);
    setPopKey((k) => k + 1);

    setPending(true);
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productSlug)}/upvote`,
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      if (res.status === 401) {
        setOverride(previousOverride);
        broadcastSync(
          previousOverride ? previousOverride.upvoted : serverInitiallyUpvoted,
          previousOverride ? previousOverride.count : initialCount
        );
        await signInWithGoogle(
          typeof window !== "undefined" ? window.location.pathname : "/discover"
        );
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setOverride(previousOverride);
        broadcastSync(
          previousOverride ? previousOverride.upvoted : serverInitiallyUpvoted,
          previousOverride ? previousOverride.count : initialCount
        );
        showToast(errData?.error || "Upvote failed", "error");
        return;
      }

      const data = await res.json();
      if (typeof data?.upvotes === "number") {
        setOverride({ upvoted: Boolean(data.upvoted), count: data.upvotes });
        broadcastSync(Boolean(data.upvoted), data.upvotes);
      }
      fetchUserProfile({ force: true }).catch(() => {});
      router.refresh();
    } catch (err) {
      setOverride(previousOverride);
      broadcastSync(
        previousOverride ? previousOverride.upvoted : serverInitiallyUpvoted,
        previousOverride ? previousOverride.count : initialCount
      );
      showToast(friendlyErrorMessage(err, "Upvote failed"), "error");
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={pending}
      aria-pressed={upvoted}
      aria-label={
        upvoted ? `Remove upvote for ${productName}` : `Upvote ${productName}`
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-numbers tabular-nums font-semibold transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:opacity-70 ${
        compact ? "h-8 px-2.5 text-[13px]" : "h-10 min-w-[74px] px-3.5 text-[14px]"
      } ${
        upvoted
          ? "border border-[#1D4ED8]/30 bg-[#1D4ED8]/[0.06] text-[#1D4ED8]"
          : "card-ring bg-white text-[#0B0C0E] hover:border-[#D5D8E0] hover:bg-[#FAFAFC]"
      }`}
    >
      <ArrowFatUp
        size={compact ? 14 : 16}
        weight={upvoted ? "fill" : "regular"}
        className={upvoted ? "text-[#1D4ED8]" : "text-[#6B7280]"}
      />
      <span
        key={popKey}
        className={popKey > 0 ? "inline-block animate-count-pop" : "inline-block"}
      >
        {count}
      </span>
    </button>
  );
}
