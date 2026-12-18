-- ============================================================================
-- UniBuilds Initial Schema (Supabase Auth Native + Strict RLS)
-- Migration: 0001_initial_schema.sql
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. CAMPUSES
-- ============================================================================
create table if not exists public.campuses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  short text not null,
  name text not null,
  city text not null,
  state text not null,
  country text not null default 'NG',
  tagline text,
  color text not null default '#0B0C0E',
  trend text not null default 'up'
    check (trend in ('up', 'down')),
  landmarks text[] not null default '{}',
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. CAMPUS COMMUNITIES (e.g. FUTA Techies, GDG FUTA)
-- ============================================================================
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  campus_id uuid not null references public.campuses(id) on delete cascade,
  name text not null,
  url text not null,
  created_at timestamptz not null default now(),
  unique (campus_id, name)
);

create index if not exists idx_communities_campus_id
  on public.communities(campus_id);

-- ============================================================================
-- 3. BUILDERS (Synced with Supabase Auth `auth.users`)
-- Note: `user_id` is nullable so showcase/seeded builders can exist prior to
-- claiming their account via Google OAuth. Once signed in, `user_id = auth.uid()`.
-- ============================================================================
create table if not exists public.builders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  email text,
  name text not null,
  handle text not null unique,
  avatar_id text not null default 'futa-hoodie'
    check (avatar_id in (
      'futa-hoodie',
      'emerald-crew',
      'slate-tee',
      'amber-cap',
      'violet-knit',
      'rose-jacket'
    )),
  initials text not null default 'UB',
  avatar_bg text not null default '#181A1F',
  role text not null default 'student'
    check (role in ('student', 'editor', 'admin')),
  campus_id uuid references public.campuses(id) on delete set null,
  custom_campus_request text,
  quote text,
  featured_product text,
  is_featured boolean not null default false,
  public_profile boolean not null default true,
  notify_upvotes boolean not null default true,
  notify_approvals boolean not null default true,
  notify_weekly_digest boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_builders_campus_id
  on public.builders(campus_id);

create index if not exists idx_builders_public_featured
  on public.builders(public_profile, is_featured);

-- ============================================================================
-- 4. PRODUCTS
-- ============================================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  campus_id uuid not null references public.campuses(id) on delete cascade,
  submitted_by uuid not null references public.builders(id) on delete cascade,
  slug text not null unique,
  name text not null,
  tagline text not null,
  description text,
  alt_to text,
  category text not null
    check (category in (
      'finance',
      'education',
      'navigation',
      'commerce',
      'utilities',
      'social'
    )),
  live_url text not null,
  logo_url text,
  dark_logo_well boolean not null default false,
  upvote_count integer not null default 0 check (upvote_count >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create index if not exists idx_products_campus_status
  on public.products(campus_id, status);

create index if not exists idx_products_submitted_by
  on public.products(submitted_by);

create index if not exists idx_products_status_upvotes
  on public.products(status, upvote_count desc);

-- ============================================================================
-- 5. UPVOTES (1 upvote per builder per product + atomic counter trigger)
-- ============================================================================
create table if not exists public.upvotes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (product_id, builder_id)
);

create index if not exists idx_upvotes_product_id
  on public.upvotes(product_id);

create index if not exists idx_upvotes_builder_id
  on public.upvotes(builder_id);

-- ============================================================================
-- 6. TOP BUILDER STORIES (Curated by Chief Editor / Admin)
-- ============================================================================
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  quote text not null,
  title text,
  content_md text,
  read_time text not null default '4 min read',
  portrait_bg text not null default '#1F2937',
  builder_id uuid not null references public.builders(id) on delete cascade,
  campus_id uuid not null references public.campuses(id) on delete cascade,
  featured_product_id uuid references public.products(id) on delete set null,
  author_id uuid references public.builders(id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_stories_builder_id
  on public.stories(builder_id);

create index if not exists idx_stories_campus_id
  on public.stories(campus_id);

create index if not exists idx_stories_featured_product_id
  on public.stories(featured_product_id);

create index if not exists idx_stories_author_id
  on public.stories(author_id);

create index if not exists idx_stories_published
  on public.stories(status, published_at desc);

-- ============================================================================
-- 7. NOTIFICATIONS (In-app feed + Email delivery deduplication)
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.builders(id) on delete cascade,
  type text not null
    check (type in (
      'upvote_milestone',
      'submission_approved',
      'campus_approved',
      'weekly_digest'
    )),
  title text not null,
  body text not null,
  action_url text,
  dedupe_key text unique,
  read_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_unread
  on public.notifications(recipient_id, created_at desc)
  where read_at is null;

-- ============================================================================
-- 8. TRIGGERS & HELPER FUNCTIONS (Locked search_path)
-- ============================================================================

-- Keep `builders.updated_at` current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_builders_updated_at on public.builders;
create trigger trg_builders_updated_at
before update on public.builders
for each row execute function public.set_updated_at();

-- Prevent client-side privilege escalation on `builders.role`
create or replace function public.prevent_builder_role_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if current_user not in ('postgres', 'service_role', 'supabase_admin') then
      raise exception 'Permission denied: cannot modify builder role';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_builder_role_escalation on public.builders;
create trigger trg_prevent_builder_role_escalation
before update on public.builders
for each row execute function public.prevent_builder_role_escalation();

-- Atomic upvote counter on `products`
create or replace function public.sync_product_upvote_count()
returns trigger
language plpgsql
security definer
set search_path = ''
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

-- Restrict direct execution of trigger function
revoke execute on function public.sync_product_upvote_count() from public, anon, authenticated;

drop trigger if exists trg_sync_product_upvote_count on public.upvotes;
create trigger trg_sync_product_upvote_count
after insert or delete on public.upvotes
for each row execute function public.sync_product_upvote_count();

-- ============================================================================
-- 9. VIEWS (Always `security_invoker = true` so RLS is enforced)
-- ============================================================================
create or replace view public.campus_leaderboard
with (security_invoker = true) as
select
  c.id,
  c.slug,
  c.short,
  c.name,
  c.city,
  c.state,
  c.tagline,
  c.color,
  c.trend,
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

create or replace view public.public_builders
with (security_invoker = true) as
select
  b.id,
  b.handle,
  b.name,
  b.avatar_id,
  b.initials,
  b.avatar_bg,
  b.campus_id,
  b.quote,
  b.featured_product,
  b.is_featured,
  b.created_at
from public.builders b
where b.public_profile = true;

-- ============================================================================
-- 10. COLUMN PRIVILEGES & ROW-LEVEL SECURITY (RLS)
-- ============================================================================

-- Never expose `builders.email` via PostgREST to anon/authenticated roles
revoke select on public.builders from anon, authenticated;
grant select (
  id,
  user_id,
  name,
  handle,
  avatar_id,
  initials,
  avatar_bg,
  role,
  campus_id,
  custom_campus_request,
  quote,
  featured_product,
  is_featured,
  public_profile,
  notify_upvotes,
  notify_approvals,
  notify_weekly_digest,
  created_at,
  updated_at
) on public.builders to anon, authenticated;

grant select on public.campus_leaderboard to anon, authenticated;
grant select on public.public_builders to anon, authenticated;

-- Enable RLS on every table in `public`
alter table public.campuses enable row level security;
alter table public.communities enable row level security;
alter table public.builders enable row level security;
alter table public.products enable row level security;
alter table public.upvotes enable row level security;
alter table public.stories enable row level security;
alter table public.notifications enable row level security;

-- CAMPUSES
drop policy if exists "Public can read approved campuses" on public.campuses;
create policy "Public can read approved campuses"
  on public.campuses
  for select
  to anon, authenticated
  using (is_approved = true);

-- COMMUNITIES
drop policy if exists "Public can read communities of approved campuses" on public.communities;
create policy "Public can read communities of approved campuses"
  on public.communities
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.campuses c
      where c.id = campus_id and c.is_approved = true
    )
  );

-- BUILDERS
drop policy if exists "Public can read public builder profiles" on public.builders;
create policy "Public can read public builder profiles"
  on public.builders
  for select
  to anon, authenticated
  using (public_profile = true or (select auth.uid()) = user_id);

drop policy if exists "Authenticated users can insert own builder profile" on public.builders;
create policy "Authenticated users can insert own builder profile"
  on public.builders
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id and role = 'student');

drop policy if exists "Authenticated users can update own builder profile" on public.builders;
create policy "Authenticated users can update own builder profile"
  on public.builders
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- PRODUCTS
drop policy if exists "Public can read approved products" on public.products;
create policy "Public can read approved products"
  on public.products
  for select
  to anon, authenticated
  using (
    status = 'approved'
    or exists (
      select 1 from public.builders b
      where b.id = submitted_by and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "Authenticated users can submit pending products" on public.products;
create policy "Authenticated users can submit pending products"
  on public.products
  for insert
  to authenticated
  with check (
    status = 'pending'
    and exists (
      select 1 from public.builders b
      where b.id = submitted_by and b.user_id = (select auth.uid())
    )
  );

-- UPVOTES
drop policy if exists "Authenticated users can read own upvotes" on public.upvotes;
create policy "Authenticated users can read own upvotes"
  on public.upvotes
  for select
  to authenticated
  using (
    exists (
      select 1 from public.builders b
      where b.id = builder_id and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "Authenticated users can insert own upvotes" on public.upvotes;
create policy "Authenticated users can insert own upvotes"
  on public.upvotes
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.builders b
      where b.id = builder_id and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "Authenticated users can delete own upvotes" on public.upvotes;
create policy "Authenticated users can delete own upvotes"
  on public.upvotes
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.builders b
      where b.id = builder_id and b.user_id = (select auth.uid())
    )
  );

-- STORIES
drop policy if exists "Public can read published stories" on public.stories;
create policy "Public can read published stories"
  on public.stories
  for select
  to anon, authenticated
  using (status = 'published');

-- NOTIFICATIONS
drop policy if exists "Authenticated users can read own notifications" on public.notifications;
create policy "Authenticated users can read own notifications"
  on public.notifications
  for select
  to authenticated
  using (
    exists (
      select 1 from public.builders b
      where b.id = recipient_id and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "Authenticated users can mark own notifications read" on public.notifications;
create policy "Authenticated users can mark own notifications read"
  on public.notifications
  for update
  to authenticated
  using (
    exists (
      select 1 from public.builders b
      where b.id = recipient_id and b.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.builders b
      where b.id = recipient_id and b.user_id = (select auth.uid())
    )
  );
