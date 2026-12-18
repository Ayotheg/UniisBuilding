-- ============================================================================
-- Migration: 0006_community_submissions.sql
-- Enables community leads to submit their campus club (status = 'pending')
-- via /submit and admins to approve/reject them in /admin.
-- Existing seeded communities remain status = 'approved'.
-- ============================================================================

alter table public.communities
  add column if not exists status text not null default 'approved'
    check (status in ('pending', 'approved', 'rejected')),
  add column if not exists submitted_by uuid references public.builders(id) on delete set null;

create index if not exists idx_communities_status
  on public.communities(status, created_at desc);

grant insert, update, delete on public.communities to authenticated;

drop policy if exists "Public can read communities" on public.communities;
create policy "Public can read approved communities"
  on public.communities
  for select
  to anon, authenticated
  using (status = 'approved');

drop policy if exists "Authenticated users can submit pending communities" on public.communities;
create policy "Authenticated users can submit pending communities"
  on public.communities
  for insert
  to authenticated
  with check (status = 'pending');

drop policy if exists "Admins can manage all communities" on public.communities;
create policy "Admins can manage all communities"
  on public.communities
  for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());
