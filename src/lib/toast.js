export const TOAST_EVENT = "unibuilds:toast";

export function isBrowserOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/**
 * Turn raw fetch / JS errors into short, human-readable messages.
 */
export function friendlyErrorMessage(err, fallback = "Something went wrong") {
  if (isBrowserOffline()) {
    return "You're offline";
  }

  const raw = typeof err === "string" ? err : err?.message || "";
  if (!raw) return fallback;

  const lower = raw.toLowerCase();
  if (
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("load failed") ||
    lower.includes("network request failed")
  ) {
    return "No connection";
  }

  return raw;
}

/**
 * Trigger a global floating toast pill from anywhere on the client.
 * @param {string} message
 * @param {"error" | "success" | "info"} variant
 */
export function showToast(message, variant = "error") {
  if (typeof window === "undefined" || !message) return;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        message: String(message),
        variant,
      },
    })
  );
}
