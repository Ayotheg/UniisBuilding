import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/backend/supabase/config";
import { createServerSupabaseClient } from "@/backend/supabase/server";
import { submitProduct } from "@/backend/services/products.service";
import { getProducts, getProductsByCampus } from "@/lib/queries";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const campus = searchParams.get("campus");
  const category = searchParams.get("category");

  const products = campus
    ? await getProductsByCampus(campus, category)
    : await getProducts();

  return NextResponse.json({ products });
}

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
        { error: "Sign in with Google to submit a product", requiresAuth: true },
        { status: 401 }
      );
    }

    const payload = await request.json();
    const result = await submitProduct(supabase, user, payload);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      { ok: true, product: result.product },
      { status: result.status }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to submit product" },
      { status: 500 }
    );
  }
}
