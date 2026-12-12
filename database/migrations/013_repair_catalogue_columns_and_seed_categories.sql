-- Keep production databases compatible with the current API even when earlier
-- catalogue migrations were skipped. These changes are safe to run repeatedly.
alter table public.categories
  add column if not exists sort_order integer not null default 0;

alter table public.products
  add column if not exists is_available boolean not null default true;

create index if not exists categories_active_position_idx
  on public.categories(is_active, sort_order, name);

create index if not exists products_available_status_idx
  on public.products(is_available, status, created_at desc);

insert into public.categories (name, slug, is_active, sort_order)
values
  ('Electronics', 'electronics', true, 0),
  ('Fashion', 'fashion', true, 1),
  ('Home & Living', 'home-living', true, 2),
  ('Beauty', 'beauty', true, 3),
  ('Food & Agriculture', 'food-agriculture', true, 4),
  ('Other', 'other', true, 5)
on conflict do nothing;
