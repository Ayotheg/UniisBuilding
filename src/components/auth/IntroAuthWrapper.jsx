"use client";

import IceCubeJarIntro from "@/components/IceCubeJarIntro";
import { signInWithGoogle } from "@/lib/authClient";

/**
 * Thin client auth wrapper around `IceCubeJarIntro` so we wire Google OAuth
 * cleanly without modifying the intro animation component.
 */
export default function IntroAuthWrapper({ logos }) {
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
