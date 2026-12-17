"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Swap-ready User Profile & Preferences Store Adapter.
 *
 * CURRENT MODE (Pre-Backend):
 *   Uses an in-memory + temporary browser storage fallback (`STORAGE_KEY`) and
 *   broadcasts changes across components (`TopBar`, `CampusPromptModal`, `ProfileView`)
 *   so the full UX works end-to-end without requiring Clerk/Supabase keys yet.
 *
 * BACKEND HANDOFF (See `docs/backend-handoff.md` §4):
 *   Replace the bodies of `fetchUserProfile`, `updateUserProfile`, and
 *   `dismissCampusPromptForSession` with calls to your `/api/me` route or
 *   Next.js Server Actions backed by Clerk `auth()` + Supabase `builders` table.
 *   No UI component changes required.
 */

const STORAGE_KEY = "unibuilds.mock_profile.v1";
const SESSION_DISMISS_KEY = "unibuilds.campus_prompt_dismissed.session";
const CHANGE_EVENT = "unibuilds:profile-updated";

export const DEFAULT_USER_PROFILE = {
  id: "mock-user-1",
  name: "Samuel Adeyemi",
  handle: "sambuilds",
  email: "sambuilds@gmail.com",
  avatarId: "futa-hoodie",
  // `null` for a brand-new user who signed in with Google (no upfront onboarding).
  // Once captured via the delayed popup or /profile, set to campus slug (e.g. "futa").
  campusSlug: null,
  customCampusRequest: null, // populated if student submits an unlisted university
  publicProfile: true,
  notifications: {
    upvotes: true,
    approvals: true,
    weeklyDigest: false,
  },
};

function readStoredProfile() {
  if (typeof window === "undefined") return DEFAULT_USER_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_USER_PROFILE,
      ...parsed,
      notifications: {
        ...DEFAULT_USER_PROFILE.notifications,
        ...(parsed.notifications || {}),
      },
    };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

function writeStoredProfile(nextProfile) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: nextProfile }));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export async function fetchUserProfile() {
  return readStoredProfile();
}

export async function updateUserProfile(patch) {
  const current = readStoredProfile();
  const next = {
    ...current,
    ...patch,
    notifications: patch.notifications
      ? { ...current.notifications, ...patch.notifications }
      : current.notifications,
  };
  writeStoredProfile(next);
  return next;
}

export async function saveUserCampus(campusSlug, customCampusName = null) {
  return updateUserProfile({
    campusSlug,
    customCampusRequest: customCampusName,
  });
}

export function isCampusPromptDismissedThisSession() {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(SESSION_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissCampusPromptForSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_DISMISS_KEY, "1");
  } catch {
    // Ignore
  }
}

/**
 * React hook for reading and updating the current user's profile across
 * `CampusPromptModal`, `ProfileView`, and `TopBar`.
 */
export function useUserProfile() {
  const [profile, setProfile] = useState(DEFAULT_USER_PROFILE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProfile(readStoredProfile());
    setHydrated(true);

    const onProfileChange = (e) => {
      setProfile(e.detail || readStoredProfile());
    };
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setProfile(readStoredProfile());
      }
    };

    window.addEventListener(CHANGE_EVENT, onProfileChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onProfileChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = useCallback(async (patch) => {
    const next = await updateUserProfile(patch);
    setProfile(next);
    return next;
  }, []);

  return { profile, hydrated, updateProfile: update };
}
