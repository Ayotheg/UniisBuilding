"use client";

import { createBrowserSupabaseClient } from "@/backend/supabase/browser";
import { isSupabaseConfigured } from "@/backend/supabase/config";

/**
 * Thin Client Auth Bridge
 * UI components call these helpers without importing `@supabase/*` directly.
 */

export async function signInWithGoogle(nextPath = "/discover") {
  if (!isSupabaseConfigured()) {
    window.location.assign(nextPath);
    return { mode: "mock" };
  }

  const safeNext =
    typeof nextPath === "string" &&
    nextPath.startsWith("/") &&
    !nextPath.startsWith("//")
      ? nextPath
      : "/discover";

  // Store desired post-login destination in a short-lived cookie so `redirectTo`
  // stays an exact query-free match for Supabase's Redirect URLs allowlist
  // (e.g. `https://uniisbuilding.vercel.app/auth/callback`).
  try {
    document.cookie = `unibuilds_auth_next=${encodeURIComponent(safeNext)}; Path=/; Max-Age=600; SameSite=Lax`;
  } catch {
    // Ignore if cookies are blocked
  }

  const supabase = createBrowserSupabaseClient();
  const redirectTo = `${window.location.origin}/auth/callback`;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
    },
  });

  if (error) {
    throw error;
  }

  return { mode: "supabase" };
}

export async function signOutUser(redirectTo = "/") {
  if (!isSupabaseConfigured()) {
    return { mode: "mock", signedOut: false };
  }

  const supabase = createBrowserSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }

  window.location.assign(redirectTo);
  return { mode: "supabase", signedOut: true };
}
