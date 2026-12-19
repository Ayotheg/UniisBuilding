-- ============================================================================
-- Migration 0009: Story Nominations (WhatsApp Leads), Story Delete & Admin Builder Featuring
-- ============================================================================

-- 1. Story Nominations submitted by students for the Chief Editor
create table if not exists public.story_nominations (
  id uuid primary key default gen_random_uuid(),
  nominated_by uuid references public.builders(id) on delete set null,
  builder_name text not null,
  builder_handle text,
  campus_name text not null,
  whatsapp_number text not null,
  reason text not null,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists idx_story_nominations_status_created
  on public.story_nominations(status, created_at desc);

grant select, insert, update, delete on public.story_nominations to authenticated;

alter table public.story_nominations enable row level security;

drop policy if exists "Authenticated users can submit story nominations" on public.story_nominations;
create policy "Authenticated users can submit story nominations"
  on public.story_nominations
  for insert
  to authenticated
  with check (true);

drop policy if exists "Editors and admins can manage story nominations" on public.story_nominations;
create policy "Editors and admins can manage story nominations"
  on public.story_nominations
  for all
  to authenticated
  using (public.current_builder_role() in ('editor', 'admin'))
  with check (public.current_builder_role() in ('editor', 'admin'));

-- 2. Allow editors and admins to delete stories cleanly
drop policy if exists "Editors and admins can delete stories" on public.stories;
create policy "Editors and admins can delete stories"
  on public.stories
  for delete
  to authenticated
  using (public.current_builder_role() in ('editor', 'admin'));

-- 3. Allow admins to toggle `is_featured` on builders for Homepage "Meet the Builders"
drop policy if exists "Admins can update builder featured flag" on public.builders;
create policy "Admins can update builder featured flag"
  on public.builders
  for update
  to authenticated
  using (public.current_builder_role() = 'admin')
  with check (public.current_builder_role() = 'admin');
