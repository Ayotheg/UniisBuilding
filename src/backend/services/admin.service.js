import { provisionBuilderForUser } from "./auth.service";

export async function requireRole(supabase, allowedRoles) {
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();

  if (authErr || !user) {
    return { error: "Authentication required", status: 401 };
  }

  const builder = await provisionBuilderForUser(supabase, user);
  if (!allowedRoles.includes(builder.role)) {
    return {
      error: `Forbidden: requires role ${allowedRoles.join(" or ")}`,
      status: 403,
    };
  }

  return { user, builder, status: 200 };
}

export async function listModerationProducts(supabase, statusFilter = "pending") {
  let query = supabase
    .from("products")
    .select(
      `
      id,
      slug,
      name,
      tagline,
      description,
      alt_to,
      category,
      live_url,
      logo_url,
      dark_logo_well,
      upvote_count,
      status,
      created_at,
      approved_at,
      campuses ( id, slug, short, name, is_approved ),
      builders:submitted_by ( id, name, handle )
    `
    )
    .order("created_at", { ascending: false });

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function moderateProduct(supabase, productId, nextStatus) {
  if (!["approved", "rejected", "pending"].includes(nextStatus)) {
    return { error: "Status must be approved, rejected, or pending.", status: 400 };
  }

  // Read previous state so re-approvals preserve approved_at and never double-email
  const { data: prev } = await supabase
    .from("products")
    .select("status, approved_at")
    .eq("id", productId)
    .maybeSingle();

  const wasAlreadyApproved = Boolean(
    prev?.status === "approved" || prev?.approved_at
  );

  const { data: updated, error: updErr } = await supabase
    .from("products")
    .update({
      status: nextStatus,
      approved_at:
        nextStatus === "approved"
          ? prev?.approved_at || new Date().toISOString()
          : prev?.approved_at || null,
    })
    .eq("id", productId)
    .select(
      `
      id,
      slug,
      name,
      status,
      approved_at,
      submitted_by,
      campuses ( id, slug, short, is_approved ),
      builders:submitted_by ( id, notify_approvals )
    `
    )
    .maybeSingle();

  if (updErr) throw updErr;
  if (!updated) {
    return { error: "Product not found", status: 404 };
  }

  // If this product came from a newly requested university, approve the university too!
  if (
    nextStatus === "approved" &&
    updated.campuses?.id &&
    updated.campuses?.is_approved === false
  ) {
    await supabase
      .from("campuses")
      .update({ is_approved: true })
      .eq("id", updated.campuses.id);
  }

  // Record in-app approval notification (deduplicated) when approved
  if (nextStatus === "approved" && updated.builders?.notify_approvals) {
    const campusSlug = updated.campuses?.slug || "";
    const campusShort = updated.campuses?.short || "your campus";
    await supabase.from("notifications").upsert(
      {
        recipient_id: updated.submitted_by,
        type: "submission_approved",
        title: `${updated.name} is now live on UniBuilds!`,
        body: `Your submission was approved and is now listed under ${campusShort}.`,
        action_url: campusSlug ? `/campus/${campusSlug}` : "/discover",
        dedupe_key: `approved:product:${updated.id}`,
      },
      { onConflict: "dedupe_key", ignoreDuplicates: true }
    );
  }

  return { status: 200, product: updated, wasAlreadyApproved };
}

export async function listAllStories(supabase) {
  const fullSelect = `
      id,
      slug,
      quote,
      title,
      content_md,
      read_time,
      portrait_bg,
      portrait_url,
      status,
      published_at,
      created_at,
      builders:builder_id ( id, name, handle, avatar_url ),
      campuses:campus_id ( id, slug, short ),
      products:featured_product_id ( id, slug, name )
    `;

  const baseSelect = `
      id,
      slug,
      quote,
      title,
      content_md,
      read_time,
      portrait_bg,
      status,
      published_at,
      created_at,
      builders:builder_id ( id, name, handle ),
      campuses:campus_id ( id, slug, short ),
      products:featured_product_id ( id, slug, name )
    `;

  let { data, error } = await supabase
    .from("stories")
    .select(fullSelect)
    .order("created_at", { ascending: false });

  if (
    error &&
    (error.code === "42501" ||
      /portrait_url|avatar_url|permission denied/i.test(
        String(error.message || "")
      ))
  ) {
    const retry = await supabase
      .from("stories")
      .select(baseSelect)
      .order("created_at", { ascending: false });
    data = retry.data;
    error = retry.error;
  }

  if (error) throw error;
  return data || [];
}

export async function createOrUpdateStory(supabase, authorBuilder, payload) {
  const slug =
    typeof payload?.slug === "string"
      ? payload.slug.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-")
      : "";
  const quote = typeof payload?.quote === "string" ? payload.quote.trim() : "";
  const builderHandle =
    typeof payload?.builderHandle === "string" ? payload.builderHandle.trim() : "";
  const campusSlug =
    typeof payload?.campusSlug === "string" ? payload.campusSlug.trim() : "";
  const productSlug =
    typeof payload?.productSlug === "string" ? payload.productSlug.trim() : null;
  const status = payload?.status === "published" ? "published" : "draft";

  if (!slug || !quote || !builderHandle || !campusSlug) {
    return {
      error: "slug, quote, builderHandle, and campusSlug are required.",
      status: 400,
    };
  }

  const [builderRes, campusRes, productRes] = await Promise.all([
    supabase.from("builders").select("id").eq("handle", builderHandle).maybeSingle(),
    supabase.from("campuses").select("id").eq("slug", campusSlug).maybeSingle(),
    productSlug
      ? supabase.from("products").select("id").eq("slug", productSlug).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (!builderRes.data) return { error: "Builder handle not found.", status: 404 };
  if (!campusRes.data) return { error: "Campus slug not found.", status: 404 };

  const portraitUrl =
    typeof payload?.portraitUrl === "string" && payload.portraitUrl.trim()
      ? payload.portraitUrl.trim()
      : null;

  const baseRow = {
    slug,
    quote,
    title: typeof payload?.title === "string" ? payload.title.trim() || null : null,
    content_md:
      typeof payload?.contentMd === "string" ? payload.contentMd : null,
    read_time:
      typeof payload?.readTime === "string" && payload.readTime.trim()
        ? payload.readTime.trim()
        : "4 min read",
    portrait_bg:
      typeof payload?.portraitBg === "string" && payload.portraitBg.trim()
        ? payload.portraitBg.trim()
        : "#1F2937",
    builder_id: builderRes.data.id,
    campus_id: campusRes.data.id,
    featured_product_id: productRes.data?.id || null,
    author_id: authorBuilder.id,
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
  };

  let { data: story, error: upsertErr } = await supabase
    .from("stories")
    .upsert({ ...baseRow, portrait_url: portraitUrl }, { onConflict: "slug" })
    .select("*")
    .single();

  if (upsertErr && String(upsertErr.message || "").includes("portrait_url")) {
    const retry = await supabase
      .from("stories")
      .upsert(baseRow, { onConflict: "slug" })
      .select("*")
      .single();
    story = retry.data;
    upsertErr = retry.error;
  }

  if (upsertErr) throw upsertErr;
  return { status: 200, story };
}

function parseLandmarks(raw) {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(",")
      : [];
  return Array.from(
    new Set(
      list
        .map((item) => String(item || "").trim().slice(0, 40))
        .filter(Boolean)
    )
  ).slice(0, 8);
}

export async function listAdminCampuses(supabase) {
  const { data, error } = await supabase
    .from("campuses")
    .select(
      "id, slug, short, name, city, state, tagline, color, landmarks, is_approved, created_at"
    )
    .order("is_approved", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function upsertAdminCampus(supabase, payload) {
  // Fast update by campus ID (approval toggle and/or landmarks edit)
  if (
    payload?.id &&
    (typeof payload?.isApproved === "boolean" || "landmarks" in payload)
  ) {
    const updates = {};
    if (typeof payload.isApproved === "boolean") {
      updates.is_approved = payload.isApproved;
    }
    if ("landmarks" in payload) {
      updates.landmarks = parseLandmarks(payload.landmarks);
    }

    const { data, error } = await supabase
      .from("campuses")
      .update(updates)
      .eq("id", payload.id)
      .select(
        "id, slug, short, name, city, state, tagline, color, landmarks, is_approved"
      )
      .maybeSingle();

    if (error) throw error;
    if (!data) return { error: "Campus not found", status: 404 };
    return { status: 200, campus: data };
  }

  const name = typeof payload?.name === "string" ? payload.name.trim() : "";
  const short =
    typeof payload?.short === "string"
      ? payload.short.trim().toUpperCase().slice(0, 12)
      : "";
  const slug = (short || name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const city =
    typeof payload?.city === "string" && payload.city.trim()
      ? payload.city.trim().slice(0, 60)
      : "Nigeria";
  const state =
    typeof payload?.state === "string" && payload.state.trim()
      ? payload.state.trim().slice(0, 60)
      : "Campus";
  const tagline =
    typeof payload?.tagline === "string" && payload.tagline.trim()
      ? payload.tagline.trim().slice(0, 140)
      : "Student-built campus innovation";
  const color =
    typeof payload?.color === "string" && /^#[0-9a-f]{3,8}$/i.test(payload.color.trim())
      ? payload.color.trim()
      : "#0B0C0E";
  const landmarks = parseLandmarks(payload?.landmarks);

  if (name.length < 3 || !short || !slug) {
    return {
      error: "University full name and short acronym are required.",
      status: 400,
    };
  }

  const { data: campus, error } = await supabase
    .from("campuses")
    .upsert(
      {
        slug,
        short,
        name,
        city,
        state,
        tagline,
        color,
        landmarks,
        is_approved: payload?.isApproved !== false,
      },
      { onConflict: "slug" }
    )
    .select(
      "id, slug, short, name, city, state, tagline, color, landmarks, is_approved"
    )
    .single();

  if (error) throw error;
  return { status: 200, campus };
}
