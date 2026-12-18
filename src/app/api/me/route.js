import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  getBuilderProfilePayload,
  updateBuilderProfile,
} from "@/backend/services/auth.service";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      authenticated: false,
      mode: "mock",
      profile: null,
    });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({
        authenticated: false,
        mode: "supabase",
        profile: null,
      });
    }

    const profile = await getBuilderProfilePayload(supabase, user);
    return NextResponse.json({
      authenticated: true,
      mode: "supabase",
      profile,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Authentication required", requiresAuth: true },
        { status: 401 }
      );
    }

    const patch = await request.json();
    if (!patch || typeof patch !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 }
      );
    }

    const { profile, affectsPublicDirectory } = await updateBuilderProfile(
      supabase,
      user,
      patch
    );

    if (affectsPublicDirectory) {
      revalidateTag("directory", "max");
    }

    return NextResponse.json({
      authenticated: true,
      mode: "supabase",
      profile,
    });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json(
        { error: "That builder handle is already taken." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: err?.message || "Failed to update profile" },
      { status: 500 }
    );
  }
}
