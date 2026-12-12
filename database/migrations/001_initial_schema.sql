create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  role text not null default 'buyer' check (role in ('buyer','seller','sub_admin','admin')),
  seller_status text not null default 'pending' check (seller_status in ('pending','active','suspended','rejected')),
  permissions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sellers (
  id uuid primary key references public.profiles(id) on delete cascade,
  business_name text,
  business_description text,
  address text,
  phone text,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected','suspended')),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  category text not null,
  description text,
  price numeric(14,2) not null check (price > 0),
  currency text not null default 'XAF',
  quantity integer not null default 0 check (quantity >= 0),
  image_url text,
  images text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','pending','active','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.commission_agreements (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  commission_type text not null check (commission_type in ('fixed','percentage')),
  rate numeric(14,4) not null check (rate >= 0),
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text,
  quantity integer not null default 1 check (quantity > 0),
  message text not null,
  status text not null default 'new' check (status in ('new','contacted','confirmed','closed','rejected')),
  assigned_to uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references public.enquiries(id),
  seller_id uuid not null references public.profiles(id),
  buyer_name text,
  buyer_email text,
  currency text not null default 'XAF',
  sale_amount numeric(14,2) not null check (sale_amount >= 0),
  status text not null default 'confirmed' check (status in ('pending','confirmed','cancelled','refunded')),
  recorded_by uuid references public.profiles(id),
  confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) not null check (line_total >= 0)
);

create table if not exists public.commissions (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  seller_id uuid not null references public.profiles(id),
  commission_type text not null check (commission_type in ('fixed','percentage')),
  commission_rate numeric(14,4) not null check (commission_rate >= 0),
  amount numeric(14,2) not null check (amount >= 0),
  seller_net numeric(14,2) not null check (seller_net >= 0),
  currency text not null default 'XAF',
  status text not null default 'unpaid' check (status in ('unpaid','paid','waived','disputed')),
  due_at timestamptz not null,
  paid_at timestamptz,
  verified_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.commission_payments (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references public.commissions(id) on delete cascade,
  amount numeric(14,2) not null check (amount >= 0),
  method text,
  reference text,
  notes text,
  confirmed_by uuid references public.profiles(id),
  confirmed_at timestamptz not null default now()
);

create table if not exists public.admin_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission text not null,
  granted_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (user_id, permission)
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, email, role)
  values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email,
    case when new.raw_user_meta_data->>'role'='seller' then 'seller'
         when new.raw_user_meta_data->>'role'='admin' then 'admin'
         else 'buyer' end)
  on conflict (id) do nothing;
  if new.raw_user_meta_data->>'role'='seller' then
    insert into public.sellers(id) values(new.id) on conflict (id) do nothing;
  end if;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
drop trigger if exists sellers_updated_at on public.sellers;
create trigger sellers_updated_at before update on public.sellers for each row execute procedure public.set_updated_at();
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products for each row execute procedure public.set_updated_at();
drop trigger if exists enquiries_updated_at on public.enquiries;
create trigger enquiries_updated_at before update on public.enquiries for each row execute procedure public.set_updated_at();

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','sub_admin'))
$$;

alter table public.profiles enable row level security;
alter table public.sellers enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.commission_agreements enable row level security;
alter table public.enquiries enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.commissions enable row level security;
alter table public.commission_payments enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.activity_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.platform_settings enable row level security;

create policy "Profiles readable by owner or staff" on public.profiles for select using (id=auth.uid() or public.is_staff());
create policy "Users update own profile" on public.profiles for update using (id=auth.uid()) with check (id=auth.uid());
create policy "Seller records owner or staff" on public.sellers for all using (id=auth.uid() or public.is_staff()) with check (id=auth.uid() or public.is_staff());
create policy "Categories public read" on public.categories for select using (is_active);
create policy "Staff manage categories" on public.categories for all using (public.is_staff()) with check (public.is_staff());
create policy "Public active products" on public.products for select using (status='active' or seller_id=auth.uid() or public.is_staff());
create policy "Active sellers insert products" on public.products for insert with check (seller_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='seller' and p.seller_status='active'));
create policy "Sellers own products" on public.products for update using (seller_id=auth.uid()) with check (seller_id=auth.uid());
create policy "Sellers delete own products" on public.products for delete using (seller_id=auth.uid());
create policy "Public create enquiries" on public.enquiries for insert with check (true);
create policy "Staff manage enquiries" on public.enquiries for all using (public.is_staff()) with check (public.is_staff());
create policy "Staff manage sales" on public.sales for all using (public.is_staff()) with check (public.is_staff());
create policy "Seller sees own sales" on public.sales for select using (seller_id=auth.uid());
create policy "Staff manage sale items" on public.sale_items for all using (public.is_staff()) with check (public.is_staff());
create policy "Staff manage commission agreements" on public.commission_agreements for all using (public.is_staff()) with check (public.is_staff());
create policy "Seller sees own agreements" on public.commission_agreements for select using (seller_id=auth.uid());
create policy "Staff manage commissions" on public.commissions for all using (public.is_staff()) with check (public.is_staff());
create policy "Seller sees own commissions" on public.commissions for select using (seller_id=auth.uid());
create policy "Staff manage commission payments" on public.commission_payments for all using (public.is_staff()) with check (public.is_staff());
create policy "Owner notifications" on public.notifications for select using (user_id=auth.uid());
create policy "Staff logs" on public.activity_logs for select using (public.is_staff());
create policy "Public settings read" on public.platform_settings for select using (true);

create index if not exists products_category_idx on public.products(category);
create index if not exists products_seller_idx on public.products(seller_id);
create index if not exists enquiries_status_idx on public.enquiries(status);
create index if not exists sales_seller_idx on public.sales(seller_id);
create index if not exists commissions_seller_idx on public.commissions(seller_id);
create index if not exists commissions_due_idx on public.commissions(due_at) where status='unpaid';

insert into public.categories(name,slug) values
('Electronics','electronics'),('Fashion','fashion'),('Home & Living','home-living'),
('Beauty','beauty'),('Food & Agriculture','food-agriculture'),('Other','other')
on conflict(name) do nothing;
