"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import IceCubeJarIntro from "@/components/IceCubeJarIntro";
import { signInWithGoogle } from "@/lib/authClient";
import { createBrowserSupabaseClient } from "@/backend/supabase/browser";
import { isSupabaseConfigured } from "@/backend/supabase/config";

/**
 * Thin client auth wrapper around `IceCubeJarIntro` so we wire Google OAuth
 * cleanly without modifying the intro animation component.
 * Automatically redirects already-authenticated users straight to `/discover`.
 */
export default function IntroAuthWrapper({ logos }) {
  const router = useRouter();

  useEffect(() => {
    if (!isSupabaseConfigured() || typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    // Client-side fallback if an OAuth `?code=` ever reaches `/`
    if (params.has("code")) {
      window.location.replace(`/auth/callback${window.location.search}`);
      return;
    }

    if (params.has("authError") || params.get("stay") === "1") return;

    let active = true;
    const supabase = createBrowserSupabaseClient();
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && data?.session) {
          router.replace("/discover");
        }
      })
      .catch(() => {
        // Ignore session check errors on public intro
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleContinueWithGoogle = async () => {
    try {
      await signInWithGoogle("/discover");
    } catch (err) {
      console.error("[UniBuilds] Google sign-in failed:", err?.message || err);
    }
  };

  return (
    <IceCubeJarIntro
      logos={logos}
      onContinueWithGoogle={handleContinueWithGoogle}
    />
  );
}
