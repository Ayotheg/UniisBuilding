-- ============================================================================
-- Migration 0010: Ranking System Hardening (P0 Security & Integrity)
-- - Locks down `builders.is_featured` & `builders.featured_product` against self-escalation
-- - Prevents PostgREST `products.upvote_count` pre-inflation on INSERT
-- - Hardens `upvotes` INSERT RLS: only approved products, no self/co-builder upvoting
-- - Adds atomic `public.toggle_product_upvote(p_slug text)` RPC
-- - Adds case-insensitive `builders` handle index & drops redundant upvote index
-- ============================================================================

-- 1. Protect `builders.role`, `builders.is_featured`, and `builders.featured_product`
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

  if (new.is_featured is distinct from old.is_featured)
     or (new.featured_product is distinct from old.featured_product) then
    if current_user not in ('postgres', 'service_role', 'supabase_admin')
       and not private.is_admin() then
      raise exception 'Permission denied: only admins can modify featured builder status';
    end if;
  end if;

  return new;
end;
$$;

-- 2. Force `upvote_count = 0` and `approved_at = null` on non-admin product INSERTs
create or replace function public.enforce_product_insert_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('postgres', 'service_role', 'supabase_admin') then
    new.upvote_count := 0;
    new.approved_at := null;
    new.status := 'pending';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_product_insert_defaults on public.products;
create trigger trg_enforce_product_insert_defaults
before insert on public.products
for each row execute function public.enforce_product_insert_defaults();

-- 3. Harden `upvotes` INSERT RLS: approved products only + block self & co-builder upvoting
drop policy if exists "Authenticated users can upvote" on public.upvotes;
drop policy if exists "Authenticated users can upvote approved products" on public.upvotes;
create policy "Authenticated users can upvote approved products"
  on public.upvotes
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.builders b
      where b.id = builder_id
        and b.user_id = (select auth.uid())
    )
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'approved'
        and (p.submitted_by is null or p.submitted_by <> builder_id)
    )
    and not exists (
      select 1
      from public.product_collaborators pc
      where pc.product_id = product_id
        and pc.builder_id = builder_id
    )
  );

-- 4. Atomic upvote toggle RPC (eliminates SELECT -> INSERT/DELETE race conditions)
create or replace function public.toggle_product_upvote(p_slug text)
returns table (
  upvoted boolean,
  upvote_count integer
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_builder_id uuid;
  v_product_id uuid;
  v_submitted_by uuid;
  v_deleted_id uuid;
  v_is_collab boolean;
  v_upvoted boolean;
  v_count integer;
begin
  select b.id
    into v_builder_id
  from public.builders b
  where b.user_id = (select auth.uid());

  if v_builder_id is null then
    raise exception 'Authentication required';
  end if;

  select p.id, p.submitted_by
    into v_product_id, v_submitted_by
  from public.products p
  where p.slug = p_slug
    and p.status = 'approved';

  if v_product_id is null then
    raise exception 'Product not found';
  end if;

  select exists (
    select 1
    from public.product_collaborators pc
    where pc.product_id = v_product_id
      and pc.builder_id = v_builder_id
  ) into v_is_collab;

  if v_submitted_by = v_builder_id or v_is_collab then
    raise exception 'SELF_UPVOTE_FORBIDDEN';
  end if;

  delete from public.upvotes u
  where u.product_id = v_product_id
    and u.builder_id = v_builder_id
  returning u.id into v_deleted_id;

  if v_deleted_id is not null then
    v_upvoted := false;
  else
    insert into public.upvotes (product_id, builder_id)
    values (v_product_id, v_builder_id)
    on conflict (product_id, builder_id) do nothing;
    v_upvoted := true;
  end if;

  select p.upvote_count
    into v_count
  from public.products p
  where p.id = v_product_id;

  return query select v_upvoted, coalesce(v_count, 0);
end;
$$;

revoke execute on function public.toggle_product_upvote(text) from public, anon;
grant execute on function public.toggle_product_upvote(text) to authenticated;

-- 5. Index hygiene: case-insensitive handle index + drop redundant upvote index
create index if not exists idx_builders_lower_handle
  on public.builders (lower(handle));

drop index if exists public.idx_upvotes_product_id;

-- 6. Allow authenticated users to delete their own builder profile (cascades products/upvotes)
grant delete on public.builders to authenticated;

drop policy if exists "Authenticated users can delete own builder profile" on public.builders;
create policy "Authenticated users can delete own builder profile"
  on public.builders
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
