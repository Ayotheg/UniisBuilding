import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import {
  moderateProduct,
  requireRole,
} from "@/backend/services/admin.service";
import { sendProductApprovedEmail } from "@/backend/services/resend.service";

export async function PATCH(request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const { id } = await params;
    const body = await request.json();
    const result = await moderateProduct(supabase, id, body?.status);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    // Notify submitter via Resend when their product is approved (respecting notify_approvals)
    if (
      body?.status === "approved" &&
      result.product?.submitted_by &&
      result.product?.builders?.notify_approvals !== false
    ) {
      try {
        const { url, secretKey } = getSupabaseConfig();
        if (url && secretKey) {
          const adminClient = createClient(url, secretKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: submitter } = await adminClient
            .from("builders")
            .select("email, name")
            .eq("id", result.product.submitted_by)
            .maybeSingle();

          if (submitter?.email) {
            await sendProductApprovedEmail({
              email: submitter.email,
              name: submitter.name || "",
              productName: result.product.name,
              productSlug: result.product.slug,
              campusName: result.product.campuses?.short || "",
            });
          }
        }
      } catch (mailErr) {
        console.error(
          "[UniBuilds] Product approval email lookup warning:",
          mailErr?.message || mailErr
        );
      }
    }

    revalidateTag("directory", { expire: 0 });
    revalidateTag("products", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });
    revalidateTag("builders", { expire: 0 });
    revalidateTag("stories", { expire: 0 });

    return NextResponse.json({ ok: true, product: result.product });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to moderate product" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "mock", deleted: true });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const gate = await requireRole(supabase, ["admin"]);
    if (gate.error) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const { id } = await params;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;

    revalidateTag("directory", { expire: 0 });
    revalidateTag("products", { expire: 0 });
    revalidateTag("leaderboard", { expire: 0 });
    revalidateTag("builders", { expire: 0 });
    revalidateTag("stories", { expire: 0 });

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete product" },
      { status: 500 }
    );
  }
}
