-- ============================================================================
-- Migration: 0003_storage_and_admin_rls.sql
-- Adds private RLS role helpers, Admin/Editor policies, and `product-logos`
-- Supabase Storage bucket with owner-scoped upload/upsert/delete policies.
-- ============================================================================

create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.builders b
    where b.user_id = (select auth.uid())
      and b.role = 'admin'
  );
$$;

create or replace function private.is_editor_or_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.builders b
    where b.user_id = (select auth.uid())
      and b.role in ('editor', 'admin')
  );
$$;

revoke all on schema private from public;
grant usage on schema private to authenticated;
revoke execute on function private.is_admin() from public;
revoke execute on function private.is_editor_or_admin() from public;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_editor_or_admin() to authenticated;

grant update, delete on public.products to authenticated;
grant insert, update, delete on public.campuses to authenticated;
grant insert, update, delete on public.stories to authenticated;
grant insert on public.notifications to authenticated;

drop policy if exists "Admins can read all products" on public.products;
create policy "Admins can read all products"
  on public.products
  for select
  to authenticated
  using (private.is_admin());

drop policy if exists "Admins can moderate products" on public.products;
create policy "Admins can moderate products"
  on public.products
  for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using (private.is_admin());

drop policy if exists "Admins can manage campuses" on public.campuses;
create policy "Admins can manage campuses"
  on public.campuses
  for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "Editors and admins can manage stories" on public.stories;
create policy "Editors and admins can manage stories"
  on public.stories
  for all
  to authenticated
  using (private.is_editor_or_admin())
  with check (private.is_editor_or_admin());

drop policy if exists "Admins can create notifications" on public.notifications;
create policy "Admins can create notifications"
  on public.notifications
  for insert
  to authenticated
  with check (private.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-logos',
  'product-logos',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view product logos" on storage.objects;
create policy "Public can view product logos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-logos');

drop policy if exists "Authenticated users can upload own product logos" on storage.objects;
create policy "Authenticated users can upload own product logos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Authenticated users can update own product logos" on storage.objects;
create policy "Authenticated users can update own product logos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'product-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'product-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Authenticated users can delete own product logos" on storage.objects;
create policy "Authenticated users can delete own product logos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
