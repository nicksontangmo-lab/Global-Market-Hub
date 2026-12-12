alter table public.products
  add column if not exists is_available boolean not null default true;

create index if not exists products_available_status_idx
  on public.products(is_available, status, created_at desc);
