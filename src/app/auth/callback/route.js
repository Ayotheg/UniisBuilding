import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseConfig, isSupabaseConfigured } from "@/backend/supabase/config";
import { provisionBuilderForUser } from "@/backend/services/auth.service";

function sanitizeNextPath(raw) {
  if (typeof raw !== "string") return "/discover";
  const decoded = (() => {
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  })();
  return decoded.startsWith("/") && !decoded.startsWith("//")
    ? decoded
    : "/discover";
}

function resolveRequestOrigin(request, fallbackOrigin) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost && process.env.NODE_ENV !== "development") {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return fallbackOrigin;
}

/**
 * GET /auth/callback
 * Completes Supabase OAuth (Google) PKCE code exchange, attaches session cookies
 * directly onto the redirect response, lazily provisions `public.builders`, and
 * redirects straight to `/discover` (or the requested `next` path) on the first try.
 */
export async function GET(request) {
  const { searchParams, origin: urlOrigin } = new URL(request.url);
  const origin = resolveRequestOrigin(request, urlOrigin);
  const code = searchParams.get("code");

  const nextFromQuery = searchParams.get("next");
  const nextFromCookie = request.cookies.get("unibuilds_auth_next")?.value;
  const nextPath = sanitizeNextPath(nextFromQuery || nextFromCookie || "/discover");

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(`${origin}${nextPath}`);
  }

  const { url, publishableKey } = getSupabaseConfig();
  const redirectResponse = NextResponse.redirect(`${origin}${nextPath}`);
  // Clear temporary post-login destination cookie
  redirectResponse.cookies.set("unibuilds_auth_next", "", {
    path: "/",
    maxAge: 0,
  });

  try {
    // Bind cookie writes directly onto `redirectResponse` so the browser is
    // guaranteed to persist the Supabase Auth session on the 302 redirect.
    const supabase = createServerClient(url, publishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            redirectResponse.cookies.set(name, value, options);
          });
        },
      },
    });

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const user = data?.user || (await supabase.auth.getUser()).data?.user;
      if (user) {
        // Non-fatal: even if provisioning encounters a transient DB issue,
        // keep the user logged in and redirect to `/discover` (`/api/me` retries).
        try {
          await provisionBuilderForUser(supabase, user);
        } catch (provErr) {
          console.error(
            "[UniBuilds] Non-fatal builder provisioning warning:",
            provErr?.message || provErr
          );
        }
      }
      return redirectResponse;
    }

    console.error("[UniBuilds] OAuth code exchange failed:", error?.message || error);
  } catch (err) {
    console.error("[UniBuilds] OAuth callback failed:", err?.message || err);
  }

  return NextResponse.redirect(`${origin}/?authError=1`);
}
