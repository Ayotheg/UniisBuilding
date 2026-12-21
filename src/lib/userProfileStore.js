"use client";

import { useCallback, useEffect, useState } from "react";
import {
  friendlyErrorMessage,
  isBrowserOffline,
  showToast,
} from "@/lib/toast";

/**
 * Contract Bridge: User Profile & Preferences Store Adapter.
 *
 * - When a user is authenticated with Supabase Auth, reads & writes live
 *   through `/api/me` backed by `public.builders` in Postgres.
 * - When unauthenticated or running without Supabase env vars, gracefully
 *   falls back to localStorage so frontend-only previews keep working.
 * - Broadcasts updates via `CHANGE_EVENT` so `TopBar`, `CampusPromptModal`,
 *   `ProfileView`, and `UpvoteButton` stay instantaneously synced.
 */

const STORAGE_KEY = "unibuilds.mock_profile.v1";
const SESSION_DISMISS_KEY = "unibuilds.campus_prompt_dismissed.session";
const CHANGE_EVENT = "unibuilds:profile-updated";

export const DEFAULT_USER_PROFILE = {
  id: null,
  name: "Guest",
  handle: "guest",
  email: "",
  avatarUrl: null,
  initials: "G",
  avatarBg: "#181A1F",
  campusSlug: null,
  customCampusRequest: null,
  publicProfile: true,
  notifications: {
    upvotes: true,
    approvals: true,
    weeklyDigest: false,
  },
  submittedCount: 0,
  upvotedCount: 0,
  upvotedProductSlugs: [],
};

let cachedAuthState = {
  checked: false,
  authenticated: false,
  profile: null,
  inflight: null,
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

function broadcastProfile(nextProfile, authenticated) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(CHANGE_EVENT, {
      detail: { profile: nextProfile, authenticated },
    })
  );
}

function writeStoredProfile(nextProfile) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
    broadcastProfile(nextProfile, false);
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export async function fetchUserProfile({ force = false } = {}) {
  if (typeof window === "undefined") return DEFAULT_USER_PROFILE;

  if (!force && cachedAuthState.checked) {
    return cachedAuthState.authenticated && cachedAuthState.profile
      ? cachedAuthState.profile
      : readStoredProfile();
  }

  if (!force && cachedAuthState.inflight) {
    return cachedAuthState.inflight;
  }

  const req = (async () => {
    try {
      const res = await fetch("/api/me", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.authenticated && data?.profile) {
          cachedAuthState = {
            checked: true,
            authenticated: true,
            profile: data.profile,
            inflight: null,
          };
          broadcastProfile(data.profile, true);
          return data.profile;
        }
      }
    } catch {
      // Network or mock fallback
    }

    cachedAuthState = {
      checked: true,
      authenticated: false,
      profile: null,
      inflight: null,
    };
    return readStoredProfile();
  })();

  cachedAuthState.inflight = req;
  return req;
}

export async function updateUserProfile(patch) {
  if (!cachedAuthState.checked) {
    await fetchUserProfile();
  }

  if (cachedAuthState.authenticated) {
    if (isBrowserOffline()) {
      showToast("You're offline", "error");
      return cachedAuthState.profile || readStoredProfile();
    }

    const previous = cachedAuthState.profile || readStoredProfile();
    const optimistic = {
      ...previous,
      ...patch,
      notifications: patch.notifications
        ? { ...(previous.notifications || {}), ...patch.notifications }
        : previous.notifications,
    };

    // Instant optimistic UI update (0ms) before network roundtrip
    cachedAuthState.profile = optimistic;
    broadcastProfile(optimistic, true);

    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.profile) {
          cachedAuthState.profile = data.profile;
          broadcastProfile(data.profile, true);
          return data.profile;
        }
        return optimistic;
      }

      const errData = await res.json().catch(() => ({}));
      // Roll back optimistic state if server rejected the update
      cachedAuthState.profile = previous;
      broadcastProfile(previous, true);
      showToast(errData?.error || "Couldn't save", "error");
      return previous;
    } catch (err) {
      cachedAuthState.profile = previous;
      broadcastProfile(previous, true);
      showToast(friendlyErrorMessage(err, "Couldn't save"), "error");
      return previous;
    }
  }

  // Mock / guest fallback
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

export function resetUserProfileCache() {
  cachedAuthState = {
    checked: false,
    authenticated: false,
    profile: null,
    inflight: null,
  };
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem("unibuilds.local_admin_products.v1");
    window.localStorage.removeItem("unibuilds.local_admin_campuses.v1");
    window.localStorage.removeItem("unibuilds.local_admin_communities.v1");
    window.localStorage.removeItem("unibuilds.local_editor_stories.v1");
    window.sessionStorage.removeItem(SESSION_DISMISS_KEY);
  } catch {
    // Ignore
  }
  broadcastProfile(DEFAULT_USER_PROFILE, false);
}

/**
 * React hook for reading and updating the current user's profile across
 * `CampusPromptModal`, `ProfileView`, `TopBar`, and `UpvoteButton`.
 */
export function useUserProfile() {
  const [profile, setProfile] = useState(DEFAULT_USER_PROFILE);
  const [authenticated, setAuthenticated] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    fetchUserProfile().then((loaded) => {
      if (!active) return;
      setProfile(loaded);
      setAuthenticated(cachedAuthState.authenticated);
      setHydrated(true);
    });

    const onProfileChange = (e) => {
      if (e.detail?.profile) {
        setProfile(e.detail.profile);
        setAuthenticated(Boolean(e.detail.authenticated));
      } else {
        setProfile(readStoredProfile());
      }
    };

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && !cachedAuthState.authenticated) {
        setProfile(readStoredProfile());
      }
    };

    window.addEventListener(CHANGE_EVENT, onProfileChange);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener(CHANGE_EVENT, onProfileChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = useCallback(async (patch) => {
    const next = await updateUserProfile(patch);
    setProfile(next);
    return next;
  }, []);

  return { profile, authenticated, hydrated, updateProfile: update };
}
