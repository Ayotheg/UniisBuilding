-- ============================================================================
-- Migration 0011: Partner Communities Featured in Global Footer
-- Normal approved communities continue to appear on their respective campus page.
-- Only communities toggled `is_footer_featured = true` by an admin appear in the global Footer.
-- ============================================================================

alter table public.communities
  add column if not exists is_footer_featured boolean not null default false;

create index if not exists idx_communities_footer_featured
  on public.communities(is_footer_featured)
  where is_footer_featured = true;
t red