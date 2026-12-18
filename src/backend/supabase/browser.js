"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

let browserClient = null;

/**
 * Singleton browser Supabase client for Client Components (Phase 2 Auth & mutations).
 */
export function createBrowserSupabaseClient() {
  if (browserClient) return browserClient;

  const { url, publishableKey } = getSupabaseConfig();
  if (!url || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  browserClient = createBrowserClient(url, publishableKey);
  return browserClient;
}
