import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { requireRole } from "@/backend/services/admin.service";

export async function DELETE(_request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    const { slug } = await params;
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["editor", "admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const { error } = await supabase.from("stories").delete().eq("slug", slug);
    if (error) throw error;

    revalidateTag("directory", { expire: 0 });
    revalidateTag("stories", { expire: 0 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete story" },
      { status: 500 }
    );
  }
}
