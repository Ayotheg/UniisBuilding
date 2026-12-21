import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseConfig } from "@/backend/supabase/config";

/**
 * Next.js 16 Proxy (`src/proxy.js`)
 * - Forwards `/?code=...` OAuth callbacks to `/auth/callback?code=...` so users
 *   never get bounced back to the intro screen if Supabase falls back to Site URL.
 * - Keeps Supabase Auth session cookies refreshed across Server Components
 *   and Route Handlers without blocking public browsing.
 */
export async function proxy(request) {
  const { pathname, searchParams } = request.nextUrl;

  // Safety net: if Supabase OAuth redirected back to Site URL `/` with `?code=`,
  // forward immediately to `/auth/callback` to complete PKCE session exchange.
  if (pathname === "/" && searchParams.has("code")) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  const { url, publishableKey } = getSupabaseConfig();
  if (!url || !publishableKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Trigger token refresh if an auth session exists
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|logos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|woff2)$).*)",
  ],
};
