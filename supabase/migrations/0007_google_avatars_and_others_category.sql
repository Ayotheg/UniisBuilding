-- ============================================================================
-- Migration 0007: Google Auth Profile Pictures, Story Portraits & 'Others' Category
-- ============================================================================

-- 1. Store original Google OAuth profile picture URL on builders
alter table public.builders
  add column if not exists avatar_url text;

-- Backfill avatar_url for any existing users who already signed in via Google OAuth
update public.builders b
set avatar_url = coalesce(
  u.raw_user_meta_data->>'avatar_url',
  u.raw_user_meta_data->>'picture'
)
from auth.users u
where b.user_id = u.id
  and b.avatar_url is null;

-- Expose avatar_url in column-level SELECT privileges (email remains hidden)
grant select (avatar_url) on public.builders to anon, authenticated;

-- 2. Optional custom portrait override on stories (falls back to builders.avatar_url)
alter table public.stories
  add column if not exists portrait_url text;

-- 3. Append avatar_url to public_builders view (preserving existing column order)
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
  b.created_at,
  b.avatar_url
from public.builders b
where b.public_profile = true;

grant select on public.public_builders to anon, authenticated;

-- 4. Add 'others' to products.category check constraint
alter table public.products
  drop constraint if exists products_category_check;

alter table public.products
  add constraint products_category_check
  check (category in (
    'finance',
    'education',
    'navigation',
    'commerce',
    'utilities',
    'social',
    'others'
  ));
