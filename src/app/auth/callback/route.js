import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { provisionBuilderForUser } from "@/backend/services/auth.service";

/**
 * GET /auth/callback
 * Completes Supabase OAuth (Google) PKCE code exchange, provisions the user's
 * `public.builders` row if first login, and redirects to `/discover`.
 */
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") || "/discover";
  // Prevent open redirects — only allow relative paths
  const nextPath = rawNext.startsWith("/") && !rawNext.startsWith("//")
    ? rawNext
    : "/discover";

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(`${origin}${nextPath}`);
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        await provisionBuilderForUser(supabase, user);
      }
      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  } catch (err) {
    console.error("[UniBuilds] OAuth callback failed:", err?.message || err);
  }

  return NextResponse.redirect(`${origin}/?authError=1`);
}
