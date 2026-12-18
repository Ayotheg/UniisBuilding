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

  const supabase = createBrowserSupabaseClient();
  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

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
