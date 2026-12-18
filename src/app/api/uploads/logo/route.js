import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { uploadProductLogo } from "@/backend/services/products.service";

export async function POST(request) {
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
        { error: "Sign in with Google to upload a logo", requiresAuth: true },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const result = await uploadProductLogo(supabase, user, file);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      {
        ok: true,
        path: result.path,
        publicUrl: result.publicUrl,
        cdnUrl: result.cdnUrl,
      },
      { status: result.status }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to upload logo" },
      { status: 500 }
    );
  }
}
