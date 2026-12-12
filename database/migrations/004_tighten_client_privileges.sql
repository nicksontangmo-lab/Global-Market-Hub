drop policy if exists "Users update own profile" on public.profiles;
drop policy if exists "Seller records owner or staff" on public.sellers;
drop policy if exists "Sellers edit own products" on public.products;
drop policy if exists "Sellers delete own products" on public.products;
drop policy if exists "Active sellers insert own products" on public.products;

create policy "Seller records visible to owner and staff"
on public.sellers for select to authenticated
using (id = auth.uid() or public.is_staff());

create policy "Users update own basic profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

revoke insert, update, delete on public.sellers from anon, authenticated;
revoke insert, update, delete on public.products from anon, authenticated;

revoke insert on public.enquiries from anon, authenticated;
grant insert (product_id, buyer_name, buyer_email, buyer_phone, quantity, message)
on public.enquiries to anon, authenticated;

drop policy if exists "Sellers upload own product images" on storage.objects;
create policy "Active sellers upload own product images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'seller' and seller_status = 'active'
  )
);

drop policy if exists "Sellers update own product images" on storage.objects;
create policy "Active sellers update own product images"
on storage.objects for update to authenticated
using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'seller' and seller_status = 'active'
  )
)
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'seller' and seller_status = 'active'
  )
);

drop policy if exists "Sellers delete own product images" on storage.objects;
create policy "Active sellers delete own product images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'seller' and seller_status = 'active'
  )
);
