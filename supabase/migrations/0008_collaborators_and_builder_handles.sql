-- ============================================================================
-- Migration 0008: Product Collaborators (Co-Builders) & Builder Social Handles
-- ============================================================================

-- 1. Many-to-many join table for co-builders across ANY campus
create table if not exists public.product_collaborators (
  product_id uuid not null references public.products(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  role_label text not null default 'Co-builder',
  created_at timestamptz not null default now(),
  primary key (product_id, builder_id)
);

create index if not exists idx_product_collaborators_builder_id
  on public.product_collaborators(builder_id);

grant select on public.product_collaborators to anon, authenticated;
grant insert, delete on public.product_collaborators to authenticated;

alter table public.product_collaborators enable row level security;

drop policy if exists "Public can read product collaborators" on public.product_collaborators;
create policy "Public can read product collaborators"
  on public.product_collaborators
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Product submitter can tag collaborators" on public.product_collaborators;
create policy "Product submitter can tag collaborators"
  on public.product_collaborators
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.products p
      join public.builders b on b.id = p.submitted_by
      where p.id = product_id
        and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "Submitter or collaborator can remove tag" on public.product_collaborators;
create policy "Submitter or collaborator can remove tag"
  on public.product_collaborators
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.builders b
      where b.id = builder_id and b.user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.products p
      join public.builders b on b.id = p.submitted_by
      where p.id = product_id and b.user_id = (select auth.uid())
    )
  );

-- 2. Optional social handles on builders (shown at the bottom of /builder/[handle])
alter table public.builders
  add column if not exists x_handle text,
  add column if not exists github_handle text,
  add column if not exists linkedin_url text,
  add column if not exists website_url text;

grant select (x_handle, github_handle, linkedin_url, website_url)
  on public.builders to anon, authenticated;

-- 3. Append social handles to public_builders view (preserving existing column order)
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
  b.avatar_url,
  b.x_handle,
  b.github_handle,
  b.linkedin_url,
  b.website_url
from public.builders b
where b.public_profile = true;

grant select on public.public_builders to anon, authenticated;
