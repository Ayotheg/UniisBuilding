import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { provisionBuilderForUser } from "@/backend/services/auth.service";
import { requireRole } from "@/backend/services/admin.service";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock", nominations: [] });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["editor", "admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const { data, error } = await supabase
      .from("story_nominations")
      .select(
        "id, builder_name, builder_handle, campus_name, whatsapp_number, reason, status, created_at, nominator:nominated_by ( name, handle )"
      )
      .order("created_at", { ascending: false });

    if (error) {
      if (String(error.message || "").includes("story_nominations")) {
        return NextResponse.json({ ok: true, nominations: [] });
      }
      throw error;
    }

    return NextResponse.json({ ok: true, nominations: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to load nominations" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: true, mode: "mock", nomination: { id: `mock-nom-${Date.now()}` } },
      { status: 201 }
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
        { error: "Sign in with Google to nominate a builder.", requiresAuth: true },
        { status: 401 }
      );
    }

    const payload = await request.json();
    const builderName =
      typeof payload?.builderName === "string" ? payload.builderName.trim() : "";
    const builderHandle =
      typeof payload?.builderHandle === "string"
        ? payload.builderHandle.trim().replace(/^@/, "").slice(0, 40) || null
        : null;
    const campusName =
      typeof payload?.campusName === "string" ? payload.campusName.trim() : "";
    const whatsappNumber =
      typeof payload?.whatsappNumber === "string"
        ? payload.whatsappNumber.trim().replace(/[^\d+()\-\s]/g, "").slice(0, 24)
        : "";
    const reason =
      typeof payload?.reason === "string" ? payload.reason.trim() : "";

    if (builderName.length < 2) {
      return NextResponse.json(
        { error: "Enter the builder's name." },
        { status: 400 }
      );
    }
    if (campusName.length < 2) {
      return NextResponse.json(
        { error: "Enter the builder's university." },
        { status: 400 }
      );
    }
    if (whatsappNumber.replace(/\D/g, "").length < 7) {
      return NextResponse.json(
        { error: "Enter a valid WhatsApp number so our editor can reach them." },
        { status: 400 }
      );
    }
    if (reason.length < 8) {
      return NextResponse.json(
        { error: "Add a short sentence on why they deserve a story." },
        { status: 400 }
      );
    }

    const nominator = await provisionBuilderForUser(supabase, user);

    const { data, error } = await supabase
      .from("story_nominations")
      .insert({
        nominated_by: nominator.id,
        builder_name: builderName.slice(0, 80),
        builder_handle: builderHandle,
        campus_name: campusName.slice(0, 100),
        whatsapp_number: whatsappNumber,
        reason: reason.slice(0, 400),
        status: "new",
      })
      .select("id, builder_name, campus_name, whatsapp_number, status, created_at")
      .single();

    if (error) throw error;

    return NextResponse.json({ ok: true, nomination: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to submit nomination" },
      { status: 500 }
    );
  }
}
