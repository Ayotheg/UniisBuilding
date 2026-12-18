-- ============================================================================
-- Migration: 0002_grant_data_api_access.sql
-- Explicitly grant Data API (PostgREST) privileges to anon & authenticated
-- roles while RLS continues to enforce row-level security on every table.
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select on
  public.campuses,
  public.communities,
  public.products,
  public.stories,
  public.campus_leaderboard,
  public.public_builders
to anon, authenticated;

grant insert, update on public.builders to authenticated;
grant insert on public.products to authenticated;
grant select, insert, delete on public.upvotes to authenticated;
grant select, update on public.notifications to authenticated;
