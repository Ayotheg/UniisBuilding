"use client";

import { useState } from "react";
import { ArrowFatUp } from "@phosphor-icons/react";

export default function UpvoteButton({
  initialCount,
  productName = "product",
  compact = false,
}) {
  const [upvoted, setUpvoted] = useState(false);
  const count = initialCount + (upvoted ? 1 : 0);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setUpvoted((prev) => !prev);
      }}
      aria-pressed={upvoted}
      aria-label={
        upvoted ? `Remove upvote for ${productName}` : `Upvote ${productName}`
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-numbers tabular-nums font-semibold transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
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
      <span>{count}</span>
    </button>
  );
}
