# UniBuilds — Backend Engineering Handoff Guide

This document contains everything needed to wire **Clerk (Google Auth)**, **Supabase (PostgreSQL + Storage)**, **Delayed Campus Capture**, **Upvotes**, **Notifications**, and **Role-Based Admin/Editor Access** into the existing UniBuilds Next.js frontend.

---

## 1. Architecture & Next.js 16 Guardrails

- **Stack:** Next.js `16.5.2` (App Router, JavaScript `.js`/`.jsx` only — no TypeScript required), Tailwind CSS `4.3.3`.
- **`cacheComponents: true` is enabled** in `next.config.mjs` (Next.js 16 Partial Prerendering / Cache Components):
  - Public directory pages (`/discover`, `/campuses`, `/campus/[slug]`) prerender static HTML shells for fast SEO.
  - **Rule:** Never call dynamic request APIs (`cookies()`, `headers()`, Clerk `auth()` / `currentUser()`) directly at the top level of an uncached Server Component without wrapping it in `<Suspense>`—or fetch user-specific session state from client hooks (`/api/me`) and mutate via Route Handlers or Server Actions.
- **Zero-UI-Rewrite Adapter Pattern:** The entire frontend reads/writes through **two clean files**:
  1. `src/lib/queries.js` — public directory reads (`getCampuses`, `getCampus`, `getLeaderboard`, `getProducts`, `getProductsByCampus`, `getBuilders`, `getStories`).
  2. `src/lib/userProfileStore.js` — authenticated user profile, delayed school capture, illustrated avatar preset, and notification preferences (`fetchUserProfile`, `updateUserProfile`, `saveUserCampus`, `useUserProfile`).

---

## 2. Environment Variables

Copy `.env.example` to `.env.local` and populate:

- **Clerk:** Enable **Google OAuth only** in the Clerk Dashboard (disable password/phone fields so login matches the single *"Continue with Google"* button on `/`). Configure Clerk's **Supabase integration** (Third-Party Auth) so Supabase RLS can verify `auth.jwt() ->> 'sub'`.
- **Supabase:** Project URL, `ANON_KEY` (public reads + Clerk-authenticated RLS), and `SERVICE_ROLE_KEY` (server-only webhooks & cron jobs).
- **Resend + Cron:** For sending transactional emails (upvote milestones, product approval, Sunday campus digest).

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
-- 3. USERS / BUILDERS (Synced with Clerk)
-- Note: `campus_id` is intentionally NULLABLE so first-time Google login has
-- zero upfront onboarding friction. Captured later via CampusPromptModal.
-- Note: `avatar_id` stores one of the 6 SVG preset IDs (never real photos).
-- ============================================================================
create table public.builders (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text not null unique,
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
- **Authenticated self-update:** A signed-in user (`clerk_user_id = (select auth.jwt() ->> 'sub')`) can `SELECT` and `UPDATE` their own row in `builders` (except the `role` column—guard `role` changes with a trigger or Service Role route!), `INSERT`/`DELETE` their own `upvotes`, `INSERT` pending `products`, and `SELECT`/`UPDATE` (`read_at`) their own `notifications`.
- **Editor & Admin:** Users with `role in ('editor', 'admin')` can manage `stories`; users with `role = 'admin'` can approve `products` and `campuses`.

---

## 4. Auth & Delayed School Capture Flow (Exact Wiring)

### Step A — Intro Screen (`src/components/IceCubeJarIntro.jsx`)
- `IceCubeJarIntro` already accepts an `onContinueWithGoogle` prop.
- Wrap the app in `<ClerkProvider>` inside `src/app/layout.js` (or pass a thin client wrapper on `/`).
- In `onContinueWithGoogle`, trigger Clerk OAuth directly to `/discover` with **zero onboarding questions**:
  ```js
  signIn.authenticateWithRedirect({
    strategy: "oauth_google",
    redirectUrl: "/sso-callback",
    redirectUrlComplete: "/discover",
  });
  ```
- If the user already has an active Clerk session when visiting `/`, redirect directly to `/discover`.

### Step B — Provisioning the User Row (No Real Photos!)
- Via Clerk `user.created` webhook (`POST /api/webhooks/clerk`) **or** lazy upsert inside `GET /api/me`:
  - Insert into `public.builders`:
    - `clerk_user_id`: Clerk `user.id`
    - `email`: primary Google email
    - `name`: `firstName + lastName` (fallback to email prefix)
    - `handle`: slugified unique handle (e.g. `sambuilds` or `sam_482`)
    - `avatar_id`: pick deterministically from `['futa-hoodie', 'emerald-crew', 'slate-tee', 'amber-cap', 'violet-knit', 'rose-jacket']` (e.g. `presets[hash(user.id) % 6]`). **Do not store or display Clerk's `imageUrl`**—every user on UniBuilds uses an illustrated SVG avatar (`src/components/ui/IllustratedAvatar.jsx`).
    - `campus_id`: **`NULL`** initially.

### Step C — Delayed School Picker (`CampusPromptModal.jsx` + `userProfileStore.js`)
The frontend flow is **already built and wired**:
1. User lands on `/discover` and browses freely.
2. `src/components/onboarding/CampusPromptModal.jsx` checks `profile.campusSlug === null && profile.customCampusRequest === null`.
3. Once the user **scrolls past the Campus Leaderboard** (as soon as the *Top shipped* section enters the viewport), the minimal *"Which university are you from?"* modal appears immediately.
4. When they tap a listed campus (e.g. `FUTA`) or submit an unlisted university (`"My school isn't listed"`):
   - It calls `saveUserCampus(campusSlug, customCampusName)` in `src/lib/userProfileStore.js`.
   - **Your backend task in `src/lib/userProfileStore.js`:**
     - Replace `fetchUserProfile()` with `fetch("/api/me").then(r => r.json())`.
     - Replace `updateUserProfile(patch)` with `fetch("/api/me", { method: "PATCH", body: JSON.stringify(patch) }).then(r => r.json())` (keep the `window.dispatchEvent(new CustomEvent(CHANGE_EVENT, ...))` line so `TopBar`, `CampusPromptModal`, and `ProfileView` stay synced instantaneously!).
   - In `PATCH /api/me`:
     - Resolve `campusSlug` -> `campuses.id` and update `builders.campus_id` (or store `builders.custom_campus_request` and optionally insert an unapproved `campuses` row with `is_approved = false` for admin review).
     - Because `campus_id` is now non-null in Postgres, `GET /api/me` returns `campusSlug: "futa"` on every device (phone, tablet, laptop) and **never asks the user again**.

### Step D — Profile Page (`src/components/profile/ProfileView.jsx`)
- Already reads and updates `name`, `handle`, `avatarId`, `campusSlug`, `publicProfile`, and `notifications` (`upvotes`, `approvals`, `weeklyDigest`) through `useUserProfile()`.
- Wire the top-right round Sign Out button (`onClick`) to Clerk's `useClerk().signOut({ redirectUrl: "/" })`.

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

### 5.2 Event 2 — Product & Campus Approvals
In your Admin approval endpoint (`PATCH /api/admin/products/[id]`):
1. Verify caller has `builders.role === 'admin'`.
2. Update `products.status = 'approved', approved_at = now()`.
3. Fetch `owner` (`products.submitted_by`). If `owner.notify_approvals === true`:
   - Insert notification (`dedupe_key = "approved:product:" + product.id`) and send Resend email with a direct link to `/campus/<slug>`.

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

---

## 7. Roles for Founder & Chief Editor (No Shared Google Passwords)

1. Both the **Founder** and **Chief Editor** sign in normally with their own Google accounts via Clerk.
2. In Supabase Table Editor (`public.builders`), set:
   - Founder's row: `role = 'admin'`
   - Chief Editor's row: `role = 'editor'`
3. Protect future moderation/editorial routes:
   - `/admin` -> requires `role === 'admin'` (product & campus moderation queue).
   - `/admin/stories` -> requires `role in ('editor', 'admin')` (Markdown/rich-text editor writing to `public.stories`).
