"use client";

import { useState } from "react";
import { ArrowFatUp } from "@phosphor-icons/react";
import { useUserProfile } from "@/lib/userProfileStore";

export default function UpvoteButton({
  initialCount,
  productSlug = null,
  productName = "product",
  compact = false,
}) {
  const { profile, authenticated } = useUserProfile();
  const serverInitiallyUpvoted = Boolean(
    authenticated &&
      productSlug &&
      profile?.upvotedProductSlugs?.includes(productSlug)
  );

  // Local override once user interacts (null = follow server/initial state)
  const [override, setOverride] = useState(null);
  const [pending, setPending] = useState(false);
  const [popKey, setPopKey] = useState(0);

  const upvoted = override ? override.upvoted : serverInitiallyUpvoted;
  const count = override
    ? override.count
    : initialCount;

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (pending) return;

    const nextUpvoted = !upvoted;
    const optimisticCount = Math.max(0, count + (nextUpvoted ? 1 : -1));
    const previousOverride = override;
    setOverride({ upvoted: nextUpvoted, count: optimisticCount });
    setPopKey((k) => k + 1);

    if (!authenticated || !productSlug) {
      return;
    }

    setPending(true);
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productSlug)}/upvote`,
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      if (!res.ok) {
        setOverride(previousOverride);
        return;
      }

      const data = await res.json();
      if (typeof data?.upvotes === "number") {
        setOverride({ upvoted: Boolean(data.upvoted), count: data.upvotes });
      }
    } catch {
      setOverride(previousOverride);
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
