# Supabase setup

The frontend reads and writes through `@supabase/supabase-js`. It needs the Supabase project URL and its public anon key. Never put a `service_role` or secret key in a `VITE_` variable.

## Catalogue schema expected by the UI

The catalogue reads `categories.name`, `categories.is_active`, and `categories.sort_order`. It displays product rows from `products` with `id`, `seller_id`, `name`, `category`, `description`, `price`, `currency`, `quantity`, `image_url`, `images`, `status`, `is_available`, `created_at`, and `updated_at`.

The following SQL creates the minimum catalogue tables when they do not exist. Seller accounts need the existing `public.profiles` table first.

```sql
create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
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
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

## Public catalogue read access

This policy exposes active categories and active, available products only when their seller profile is active. It assumes the project's existing `profiles` table includes `role` and `seller_status`.

```sql
create or replace function public.is_active_seller(p_seller_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = p_seller_id and role = 'seller' and seller_status = 'active'
  )
$$;
revoke all on function public.is_active_seller(uuid) from public;
grant execute on function public.is_active_seller(uuid) to anon, authenticated;

alter table public.categories enable row level security;
alter table public.products enable row level security;

drop policy if exists "Public active categories" on public.categories;
create policy "Public active categories" on public.categories
  for select to anon, authenticated using (is_active = true);

drop policy if exists "Public eligible products" on public.products;
create policy "Public eligible products" on public.products
  for select to anon, authenticated
  using (status = 'active' and is_available = true and public.is_active_seller(seller_id));

grant select on public.categories, public.products to anon, authenticated;
```

## Full app database setup

The catalogue SQL above is not a replacement for the rest of the marketplace schema. On a new Supabase project, apply the ordered migrations in `database/migrations/001_initial_schema.sql` through `database/migrations/025_supabase_direct_frontend.sql`. Migration 025 adds the permission-checked direct Supabase access used by seller and admin screens, including enquiry submission, sale recording, payment confirmation, category management, and seller management. For an existing project, inspect its live schema and apply only migrations that are missing; do not blindly replay earlier migrations.

## Vercel environment variables

Add these two variables to the **frontend Vercel project** for every environment you deploy:

```text
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Get both values from **Supabase → Project Settings → API**. Use the anon/public key only. After saving the Vercel variables, redeploy the frontend so Vite embeds the new values in the build.
