-- ============================================================================
-- Migration: 0005_story_views.sql
-- Adds `view_count` to `public.stories` and a safe `increment_story_views` RPC
-- so any reader (anonymous or signed-in) can increment views on published stories.
-- ============================================================================

alter table public.stories
  add column if not exists view_count integer not null default 0;

create or replace function public.increment_story_views(p_slug text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_count integer;
begin
  update public.stories
     set view_count = view_count + 1
   where slug = p_slug
     and status = 'published'
  returning view_count into next_count;

  return coalesce(next_count, 0);
end;
$$;

grant execute on function public.increment_story_views(text) to anon, authenticated;
