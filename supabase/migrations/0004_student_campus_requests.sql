-- ============================================================================
-- Migration: 0004_student_campus_requests.sql
-- Allows signed-in students to request an unlisted university (is_approved = false)
-- directly when submitting a product on /submit. Only admins can set is_approved = true.
-- ============================================================================

drop policy if exists "Authenticated users can request unlisted campuses" on public.campuses;
create policy "Authenticated users can request unlisted campuses"
  on public.campuses
  for insert
  to authenticated
  with check (is_approved = false);
