"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react";

/**
 * Smart back navigation button:
 * - Uses browser history (`router.back()`) when the user arrived from another page on UniBuilds.
 * - Falls back cleanly to `fallbackHref` (e.g. "/discover" or "/campuses") if opened directly.
 */
export default function BackButton({
  fallbackHref = "/discover",
  label = "Back",
  iconOnly = false,
  ariaLabel,
  className = "",
}) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      const ref = document.referrer;
      const isSameOrigin =
        !ref ||
        (() => {
          try {
            return new URL(ref).origin === window.location.origin;
          } catch {
            return false;
          }
        })();
      if (isSameOrigin) {
        router.back();
        return;
      }
    }
    router.push(fallbackHref);
  };

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={handleBack}
        aria-label={ariaLabel || label}
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#525866] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${className}`}
      >
        <ArrowLeft size={18} weight="regular" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label={ariaLabel || label}
      className={`inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[13.5px] font-medium text-[#525866] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${className}`}
    >
      <ArrowLeft size={16} weight="regular" />
      <span>{label}</span>
    </button>
  );
}
