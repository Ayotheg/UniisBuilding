-- ============================================================================
-- Migration 0013: Grant service_role privileges on public schema objects
-- Projects created with Supabase's opt-in Data API defaults revoke automatic
-- table/sequence privileges from `service_role`, causing server-side admin
-- operations (such as DELETE /api/me account deletion) to fail with:
--   42501: permission denied for table builders
-- ============================================================================

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges for role postgres in schema public
  grant usage, select on sequences to service_role;
