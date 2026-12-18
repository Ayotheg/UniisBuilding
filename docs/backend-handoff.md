# UniBuilds — Backend Engineering Handoff Guide

This document contains everything needed to wire **Supabase Auth (Google OAuth)**, **Supabase (PostgreSQL + Storage + Edge Functions)**, **Delayed Campus Capture**, **Upvotes**, **Notifications**, and **Role-Based Admin/Editor Access** into the existing UniBuilds Next.js frontend.

---

## 1. Architecture & Next.js 16 Guardrails

- **Stack:** Next.js `16.5.2` (App Router, JavaScript `.js`/`.jsx` only — no TypeScript required), Tailwind CSS `4.3.3`.
- **`cacheComponents: true` is enabled** in `next.config.mjs` (Next.js 16 Partial Prerendering / Cache Components):
  - Public directory pages (`/discover`, `/campuses`, `/campus/[slug]`) prerender static HTML shells for fast SEO.
  - **Rule:** Never call dynamic request APIs (`cookies()`, `headers()`, `supabase.auth.getUser()`) directly at the top level of an uncached Server Component without wrapping it in `<Suspense>`—or fetch user-specific session state from client hooks (`/api/me` or browser Supabase client) and mutate via Route Handlers or Server Actions.
- **Zero-UI-Rewrite Adapter Pattern:** The entire frontend reads/writes through **two clean files**:
  1. `src/lib/queries.js` — public directory reads (`getCampuses`, `getCampus`, `getLeaderboard`, `getProducts`, `getProductsByCampus`, `getBuilders`, `getStories`).
  2. `src/lib/userProfileStore.js` — authenticated user profile, delayed school capture, illustrated avatar preset, and notification preferences (`fetchUserProfile`, `updateUserProfile`, `saveUserCampus`, `useUserProfile`).

---

## 2. Environment Variables

Copy `.env.example` to `.env.local` and populate:

- **Supabase (`@supabase/supabase-js` + `@supabase/ssr`):**
  - Enable **Google OAuth** in **Supabase Dashboard → Authentication → Providers → Google** (disable email/password signup if you want login to match the single *"Continue with Google"* button on `/`).
  - Add `http://localhost:3000/auth/callback` (and your production `/auth/callback` URL) under **Authentication → URL Configuration → Redirect URLs**.
  - Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY`.
- **Resend + Cron:** For sending transactional emails (upvote milestones, product approval via Supabase Edge Function, Sunday campus digest).

---

## 3. Supabase PostgreSQL Schema & Triggers

Run the following SQL migration in the Supabase SQL Editor:

```sql
-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. CAMPUSES
-- ============================================================================
create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  short text not null,
  name text not null,
  city text not null,
  state text not null,
  country text not null default 'NG',
  tagline text,
  color text not null default '#0B0C0E',
  landmarks text[] not null default '{}',
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. CAMPUS COMMUNITIES (e.g. FUTA Techies, GDG FUTA)
-- ============================================================================
create table public.communities (
  id uuid primary key default gen_random_uuid(),
  campus_id uuid not null references public.campuses(id) on delete cascade,
  name text not null,
  url text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. USERS / BUILDERS (1:1 with Supabase `auth.users`)
-- Note: `id` directly references `auth.users(id)` so native `auth.uid()` works
-- seamlessly across RLS policies with zero external webhook sync!
-- Note: `campus_id` is intentionally NULLABLE so first-time Google login has
-- zero upfront onboarding friction. Captured later via CampusPromptModal.
-- Note: `avatar_id` stores one of the 6 SVG preset IDs (never real photos).
-- ============================================================================
create table public.builders (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  handle text not null unique,
  avatar_id text not null default 'futa-hoodie'
    check (avatar_id in ('futa-hoodie', 'emerald-crew', 'slate-tee', 'amber-cap', 'violet-knit', 'rose-jacket')),
  role text not null default 'student'
    check (role in ('student', 'editor', 'admin')),
  campus_id uuid references public.campuses(id) on delete set null,
  custom_campus_request text,
  quote text,
  public_profile boolean not null default true,
  notify_upvotes boolean not null default true,
  notify_approvals boolean not null default true,
  notify_weekly_digest boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-provision `public.builders` row on first Google OAuth login (zero real photos stored!)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  presets text[] := array['futa-hoodie', 'emerald-crew', 'slate-tee', 'amber-cap', 'violet-knit', 'rose-jacket'];
  picked_avatar text;
  raw_name text;
  base_handle text;
begin
  -- Pick deterministic illustrated SVG avatar from user UUID (ignores Google `avatar_url`)
  picked_avatar := presets[1 + (abs(hashtext(new.id::text)) % 6)];
  raw_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(new.email, '@', 1)
  );
  base_handle := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-z0-9_]', '', 'g'));
  if length(base_handle) < 3 then
    base_handle := 'builder';
  end if;

  insert into public.builders (id, email, name, handle, avatar_id, campus_id)
  values (
    new.id,
    new.email,
    raw_name,
    base_handle || '_' || substr(replace(new.id::text, '-', ''), 1, 4),
    picked_avatar,
    null -- intentionally NULL; captured later when scrolling past Leaderboard
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- ============================================================================
-- 4. PRODUCTS
-- ============================================================================
create table public.products (
  id uuid primary key default gen_random_uuid(),
  campus_id uuid not null references public.campuses(id) on delete cascade,
  submitted_by uuid not null references public.builders(id) on delete cascade,
  slug text not null unique,
  name text not null,
  tagline text not null,
  description text,
  alt_to text,
  category text not null
    check (category in ('finance', 'education', 'navigation', 'commerce', 'utilities', 'social')),
  live_url text not null,
  logo_url text,
  dark_logo_well boolean not null default false,
  upvote_count integer not null default 0,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create index idx_products_campus_status on public.products(campus_id, status);

-- ============================================================================
-- 5. UPVOTES (1 upvote per user per product + atomic counter trigger)
-- ============================================================================
create table public.upvotes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (product_id, builder_id)
);

create or replace function public.sync_product_upvote_count()
returns trigger
language plpgsql
security definer
as $$
begin
  if (tg_op = 'INSERT') then
    update public.products
      set upvote_count = upvote_count + 1
      where id = new.product_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.products
      set upvote_count = greatest(0, upvote_count - 1)
      where id = old.product_id;
    return old;
  end if;
  return null;
end;
$$;

create trigger trg_sync_product_upvote_count
after insert or delete on public.upvotes
for each row execute function public.sync_product_upvote_count();

-- ============================================================================
-- 6. TOP BUILDER STORIES (Curated by Chief Editor / Admin)
-- ============================================================================
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  quote text not null,
  title text,
  content_md text,
  read_time text not null default '4 min read',
  builder_id uuid not null references public.builders(id) on delete cascade,
  campus_id uuid not null references public.campuses(id) on delete cascade,
  featured_product_id uuid references public.products(id) on delete set null,
  author_id uuid references public.builders(id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  published_at timestamptz
);

-- ============================================================================
-- 7. NOTIFICATIONS (In-app feed + Email delivery deduplication)
-- `dedupe_key` prevents duplicate milestone alerts if a user un-upvotes & re-upvotes.
-- ============================================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.builders(id) on delete cascade,
  type text not null
    check (type in ('upvote_milestone', 'submission_approved', 'campus_approved', 'weekly_digest')),
  title text not null,
  body text not null,
  action_url text,
  dedupe_key text unique,
  read_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notifications_recipient_unread
  on public.notifications(recipient_id, created_at desc)
  where read_at is null;

-- ============================================================================
-- 8. CAMPUS LEADERBOARD VIEW
-- ============================================================================
create or replace view public.campus_leaderboard as
select
  c.id,
  c.slug,
  c.short,
  c.name,
  c.city,
  c.state,
  c.tagline,
  c.color,
  c.landmarks,
  count(p.id) filter (where p.status = 'approved')::int as product_count,
  coalesce(sum(p.upvote_count) filter (where p.status = 'approved'), 0)::int as total_upvotes,
  (
    count(p.id) filter (where p.status = 'approved') * 10
    + coalesce(sum(p.upvote_count) filter (where p.status = 'approved'), 0)
  )::int as composite_score
from public.campuses c
left join public.products p on p.campus_id = c.id
where c.is_approved = true
group by c.id;
```

### Row-Level Security (RLS) Summary
Enable RLS on all tables (`alter table public.<name> enable row level security;`) and add policies:
- **Public read (`SELECT`):** Anyone (including anonymous visitors / Googlebot) can read `campuses` (`is_approved = true`), `communities`, `products` (`status = 'approved'`), `stories` (`status = 'published'`), and `builders` (`public_profile = true` — excluding `email` via a public view or explicit column select).
- **Authenticated self-update:** A signed-in user (`id = (select auth.uid())`) can `SELECT` and `UPDATE` their own row in `builders` (except the `role` column—guard `role` changes with a `BEFORE UPDATE` trigger so non-admins cannot escalate their own `role`!), `INSERT`/`DELETE` their own `upvotes` (`builder_id = (select auth.uid())`), `INSERT` pending `products` (`submitted_by = (select auth.uid())`), and `SELECT`/`UPDATE` (`read_at`) their own `notifications` (`recipient_id = (select auth.uid())`).
- **Editor & Admin:** Users with `role in ('editor', 'admin')` can manage `stories`; users with `role = 'admin'` can approve `products` and `campuses`.

---

## 4. Supabase Auth & Delayed School Capture Flow (Exact Wiring)

Install the official SSR packages:
```bash
npm.cmd install @supabase/supabase-js @supabase/ssr
```

Create standard browser (`src/lib/supabase/client.js`) and server (`src/lib/supabase/server.js`) clients using `@supabase/ssr`, plus `src/app/auth/callback/route.js`:
```js
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/discover";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/`);
}
```

### Step A — Intro Screen (`src/components/IceCubeJarIntro.jsx`)
- `IceCubeJarIntro` already accepts an `onContinueWithGoogle` prop.
- Pass a thin client handler on `/` that triggers Supabase Google OAuth directly to `/discover` with **zero onboarding questions**:
  ```js
  const supabase = createBrowserClient();
  await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback?next=/discover`,
    },
  });
  ```
- If the user already has an active Supabase session when visiting `/`, redirect directly to `/discover`.

### Step B — Auto-Provisioning the User Row (No Real Photos!)
- Handled **automatically in PostgreSQL** by the `on_auth_user_created` trigger in §3 above!
- The instant Google OAuth completes:
  - `public.builders` receives a row with `id = auth.users.id`, a deterministic illustrated SVG `avatar_id` (ignoring Google's `avatar_url`), and `campus_id = NULL`.
  - No external auth webhook endpoint is needed.

### Step C — Delayed School Picker (`CampusPromptModal.jsx` + `userProfileStore.js`)
The frontend flow is **already built and wired**:
1. User lands on `/discover` and browses freely.
2. `src/components/onboarding/CampusPromptModal.jsx` checks `profile.campusSlug === null && profile.customCampusRequest === null`.
3. Once the user **scrolls past the Campus Leaderboard** (as soon as the *Top shipped* section enters the viewport), the minimal *"Which university are you from?"* modal appears immediately.
4. When they tap a listed campus (e.g. `FUTA`) or submit an unlisted university (`"My school isn't listed"`):
   - It calls `saveUserCampus(campusSlug, customCampusName)` in `src/lib/userProfileStore.js`.
   - **Your backend task in `src/lib/userProfileStore.js`:**
     - Replace `fetchUserProfile()` with a Supabase query (`builders` joined with `campuses(slug)`) for `supabase.auth.getUser()` (or `fetch("/api/me")`).
     - Replace `updateUserProfile(patch)` with a Supabase `update` on `public.builders` where `id = user.id` (or `PATCH /api/me`), keeping the `window.dispatchEvent(new CustomEvent(CHANGE_EVENT, ...))` line so `TopBar`, `CampusPromptModal`, and `ProfileView` stay synced instantaneously!
   - Because `campus_id` is now non-null in Postgres, `fetchUserProfile()` returns `campusSlug: "futa"` on every device (phone, tablet, laptop) and **never asks the user again**.

### Step D — Profile Page (`src/components/profile/ProfileView.jsx`)
- Already reads and updates `name`, `handle`, `avatarId`, `campusSlug`, `publicProfile`, and `notifications` (`upvotes`, `approvals`, `weeklyDigest`) through `useUserProfile()`.
- Wire the top-right round Sign Out button (`onClick`) to:
  ```js
  await supabase.auth.signOut();
  router.push("/");
  ```

---

## 5. Notifications System Setup

The Profile page exposes three notification preferences stored on `public.builders`:
1. `notify_upvotes` (*Upvote milestones: 10, 50, 100*)
2. `notify_approvals` (*Submission approvals*)
3. `notify_weekly_digest` (*Weekly campus digest*)

### 5.1 Event 1 — Upvote Milestones (`10`, `50`, `100`)
In your `POST /api/products/[slug]/upvote` Route Handler / Server Action:
1. Insert `(product_id, builder_id)` into `public.upvotes`.
2. Read the updated `product.upvote_count` and the product owner (`submitted_by` -> `builders`).
3. If `upvote_count` is in `[10, 50, 100]` and `owner.notify_upvotes === true`:
   - Build `dedupe_key = "milestone:" + product.id + ":" + upvote_count`.
   - `INSERT INTO public.notifications (...) ON CONFLICT (dedupe_key) DO NOTHING RETURNING *`.
   - Only if a new row was inserted (meaning this milestone hasn't fired before), send a short congratulatory email via Resend (`"🎉 Maps By FUTA just passed 50 upvotes on UniBuilds!"`) and stamp `emailed_at = now()`.

### 5.2 Event 2 — Instant Approval Email via Supabase Edge Function
Using a **Supabase Database Webhook -> Supabase Edge Function** ensures that the moment an Admin approves a product (whether from `/admin` **or** directly inside the Supabase Table Editor), an instant custom listing email is dispatched asynchronously to the student builder.

1. **Create the Edge Function (`supabase/functions/notify-product-approved/index.ts`):**
```ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  // Verify shared webhook secret from Supabase Database Webhook header
  const secret = req.headers.get("x-webhook-secret");
  if (secret !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("Unauthorized", { status: 401 });
  }

  const payload = await req.json();
  const record = payload.record;
  const oldRecord = payload.old_record;

  // Fire only on transition -> 'approved'
  if (!record || record.status !== "approved" || oldRecord?.status === "approved") {
    return Response.json({ skipped: true });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Fetch builder email + preferences and campus slug
  const [{ data: builder }, { data: campus }] = await Promise.all([
    supabase
      .from("builders")
      .select("id, email, name, notify_approvals")
      .eq("id", record.submitted_by)
      .single(),
    supabase
      .from("campuses")
      .select("slug, short, name")
      .eq("id", record.campus_id)
      .single(),
  ]);

  if (!builder || !builder.notify_approvals) {
    return Response.json({ skipped: "notifications_disabled" });
  }

  const campusUrl = `${Deno.env.get("PUBLIC_APP_URL")}/campus/${campus?.slug ?? ""}`;
  const dedupeKey = `approved:product:${record.id}`;

  // Idempotent insert so re-toggling status never double-emails the builder
  const { data: notif } = await supabase
    .from("notifications")
    .upsert(
      {
        recipient_id: builder.id,
        type: "submission_approved",
        title: `${record.name} is now live on UniBuilds`,
        body: `Your product is listed on the ${campus?.short ?? "campus"} directory.`,
        action_url: campusUrl,
        dedupe_key: dedupeKey,
      },
      { onConflict: "dedupe_key", ignoreDuplicates: true }
    )
    .select()
    .maybeSingle();

  if (!notif) {
    return Response.json({ skipped: "already_sent" });
  }

  // Send custom email via Resend
  const emailRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: Deno.env.get("EMAIL_FROM") ?? "UniBuilds <notifications@yourdomain.com>",
      to: [builder.email],
      subject: `Your product ${record.name} is now live on UniBuilds`,
      html: `
        <div style="font-family: sans-serif; color: #0B0C0E; max-width: 480px; line-height: 1.55;">
          <p style="font-weight: 700; font-size: 18px; margin-bottom: 8px;">UniBuilds.</p>
          <p>Hey ${builder.name.split(" ")[0]},</p>
          <p><strong>${record.name}</strong> has been approved and is now live on the <strong>${campus?.short ?? "campus"}</strong> page.</p>
          <p style="margin: 24px 0;">
            <a href="${campusUrl}" style="background: #0B0C0E; color: #FFFFFF; padding: 11px 18px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px;">
              View on ${campus?.short ?? "UniBuilds"} →
            </a>
          </p>
          <p style="color: #6B7280; font-size: 13px;">Share your campus link with classmates to climb the leaderboard.</p>
        </div>
      `,
    }),
  });

  if (emailRes.ok) {
    await supabase
      .from("notifications")
      .update({ emailed_at: new Date().toISOString() })
      .eq("id", notif.id);
  }

  return Response.json({ sent: emailRes.ok });
});
```

2. **Wire the Database Webhook in Supabase Dashboard:**
   - Go to **Database → Webhooks → Create a new hook**:
     - **Table:** `public.products`
     - **Events:** `UPDATE`
     - **Type:** `Supabase Edge Functions` → select `notify-product-approved`
     - **HTTP Headers:** `x-webhook-secret: <your_WEBHOOK_SECRET>`
   - Set Edge Function secrets:
     ```bash
     supabase secrets set WEBHOOK_SECRET=... RESEND_API_KEY=... EMAIL_FROM="..." PUBLIC_APP_URL=https://...
     supabase functions deploy notify-product-approved --no-verify-jwt
     ```

### 5.3 Event 3 — Weekly Campus Digest (Every Sunday)
Create `src/app/api/cron/weekly-digest/route.js` secured via `Authorization: Bearer ${process.env.CRON_SECRET}` and schedule in `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/cron/weekly-digest",
      "schedule": "0 17 * * 0"
    }
  ]
}
```
Logic:
1. Query approved products created in the last 7 days grouped by `campus_id`.
2. For each `campus_id` that has ≥ 1 new product, select builders where `campus_id = <id>` and `notify_weekly_digest = true`.
3. Send a concise digest email listing the new tools shipped on their campus that week (`dedupe_key = "digest:" + builder.id + ":" + isoYearWeek`).

---

## 6. Swapping Public Reads (`src/lib/queries.js`)

Replace the mock arrays in `src/lib/queries.js` with server-side Supabase queries (keeping the exact return object shapes so zero JSX templates break):

| Function in `src/lib/queries.js` | Supabase Query Source |
| :--- | :--- |
| `getCampuses()` | `select * from campus_leaderboard` |
| `getCampus(slug)` | `select * from campus_leaderboard` (compute 1-based `rank` + join `communities`) |
| `getLeaderboard(metric)` | `select * from campus_leaderboard order by product_count desc` (or `total_upvotes desc`) |
| `getProducts()` | `select *, campuses(short, color, slug), builders(name, handle) from products where status = 'approved' order by upvote_count desc` |
| `getProductsByCampus(slug, category)` | Filter `products` by `campuses.slug` + optional `category` |
| `getBuilders(campusSlug)` | `select * from builders where public_profile = true` + their approved `products` |
| `getStories()` | `select *, builders(name), campuses(short, slug, color), products(*) from stories where status = 'published' order by published_at desc` |

> **Tip for Next.js 16 Cache Components:** Add `'use cache'` + `cacheTag('directory')` (see `node_modules/next/dist/docs/`) to the public read functions in `src/lib/queries.js`, and call `revalidateTag('directory')` whenever a product is approved, upvoted, or a story is published!

### Trending Product Ranking Formula (SQL)
For the *Top shipped* feed on `/discover`, rank approved products using a time-decay SQL expression so newly approved launches get visibility alongside all-time leaders (while `/campus/[slug]` sorts by `upvote_count desc`):
```sql
select *,
  (upvote_count + 1)::float
  / power(greatest(0, extract(epoch from (now() - coalesce(approved_at, created_at))) / 3600.0) + 2.0, 1.5)
  as trending_score
from public.products
where status = 'approved'
order by trending_score desc;
```

---

## 7. Roles & Tiptap Story Studio (`/admin` & `/admin/stories`)

1. Both the **Founder** and **Chief Editor** sign in normally with their own Google accounts via Supabase Auth.
2. In Supabase Table Editor (`public.builders`), set:
   - Founder's row: `role = 'admin'`
   - Chief Editor's row: `role = 'editor'`
3. Protected moderation & editorial routes:
   - `/admin` -> requires `role === 'admin'` (1-click Approve/Reject queue for pending `products` and unlisted `campuses`).
   - `/admin/stories` -> requires `role in ('editor', 'admin')`. Uses **Tiptap** (`@tiptap/react`) styled with UniBuilds typography tokens (`Satoshi`, `Figtree`, `#111214` pull-quotes), saving serialized HTML/JSON into `public.stories` + linking `featured_product_id` so the published story syncs directly with the Discover spotlight card.
