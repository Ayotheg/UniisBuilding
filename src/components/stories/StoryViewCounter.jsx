"use client";

import { useEffect, useState } from "react";
import { Eye } from "@phosphor-icons/react";

export function formatCompactViews(count = 0) {
  const n = Math.max(0, Number(count) || 0);
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

/**
 * Displays a clean Eye icon + tabular view count for a builder story/post.
 * When `track` is true (on `/stories/[slug]`), fires `POST /api/stories/[slug]/view`
 * once per browser session and updates the count live.
 */
export default function StoryViewCounter({
  slug,
  initialViews = 0,
  track = false,
  showLabel = false,
  tone = "muted", // "muted" | "dark-card"
  className = "",
}) {
  const [views, setViews] = useState(initialViews);

  useEffect(() => {
    setViews(initialViews);
  }, [initialViews]);

  useEffect(() => {
    if (!track || !slug) return;
    const sessionKey = `unibuilds.story_viewed.${slug}`;
    try {
      if (window.sessionStorage.getItem(sessionKey) === "1") return;
      window.sessionStorage.setItem(sessionKey, "1");
    } catch {
      // Proceed even if sessionStorage is unavailable
    }

    // Optimistic bump + fire backend RPC
    setViews((prev) => prev + 1);

    fetch(`/api/stories/${encodeURIComponent(slug)}/view`, {
      method: "POST",
      credentials: "same-origin",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (typeof data?.views === "number" && data.views > 0) {
          setViews(data.views);
        }
      })
      .catch(() => {
        // Ignore network errors cleanly
      });
  }, [slug, track]);

  const toneClass =
    tone === "dark-card" ? "text-white/60" : "text-[#8C93A3]";

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono tabular-nums text-[11.5px] ${toneClass} ${className}`}
      title={`${views.toLocaleString()} views`}
    >
      <Eye size={14} weight="regular" aria-hidden="true" />
      <span>{formatCompactViews(views)}</span>
      {showLabel && <span>{views === 1 ? "view" : "views"}</span>}
    </span>
  );
}
