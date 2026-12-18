"use client";

import { useState } from "react";

function computeInitials(name, fallback = "UB") {
  if (!name || typeof name !== "string") return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Unified user & builder avatar:
 * - Displays the user's real Google Auth profile picture (`src` / `avatarUrl`) when available.
 * - Falls back cleanly to crisp monochrome/editorial initials if unauthenticated or no image URL exists.
 */
export default function Avatar({
  src = null,
  name = "",
  initials = "",
  bg = "#181A1F",
  size = "md", // "sm" | "md" | "lg" | "xl"
  shape = "circle", // "circle" | "squircle"
  showOnlineDot = false,
  className = "",
}) {
  const [failedUrl, setFailedUrl] = useState(null);
  const showImage = Boolean(src && failedUrl !== src);
  const displayInitials = initials || computeInitials(name, "UB");

  const sizeClasses =
    {
      sm: "h-8 w-8 text-[11.5px]",
      md: "h-12 w-12 text-[14.5px]",
      lg: "h-14 w-14 text-[16px]",
      xl: "h-[72px] w-[72px] text-[20px]",
    }[size] || "h-12 w-12 text-[14.5px]";

  const radiusClass = shape === "squircle" ? "rounded-2xl" : "rounded-full";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${radiusClass} ${sizeClasses} ${className}`}
    >
      <span
        className={`inline-flex h-full w-full items-center justify-center overflow-hidden ${radiusClass} ring-1 ring-black/[0.08]`}
        style={!showImage ? { backgroundColor: bg || "#181A1F" } : undefined}
      >
        {showImage ? (
          <img
            src={src}
            alt={name || displayInitials}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrl(src)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-title font-bold leading-none tracking-[-0.02em] text-white"
          >
            {displayInitials}
          </span>
        )}
      </span>

      {showOnlineDot && (
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#059669] ring-2 ring-white"
        />
      )}
    </span>
  );
}
