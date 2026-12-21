-- ============================================================================
-- Migration 0012: Allow Builders to Delete Their Own Products
-- `upvotes` and `product_collaborators` cascade cleanly; `stories.featured_product_id` sets null.
-- ============================================================================

grant delete on public.products to authenticated;

drop policy if exists "Builders can delete own products" on public.products;
create policy "Builders can delete own products"
  on public.products
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.builders b
      where b.id = submitted_by
        and b.user_id = (select auth.uid())
    )
  );
