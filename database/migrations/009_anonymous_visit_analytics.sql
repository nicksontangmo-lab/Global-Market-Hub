create table if not exists public.site_visit_daily (
  visit_date date primary key default (timezone('utc', now())::date),
  visit_count bigint not null default 0 check (visit_count >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_page_daily (
  visit_date date not null default (timezone('utc', now())::date),
  page text not null check (page in ('/', '/catalogue', '/products', '/account', '/cart', '/enquiries', '/seller')),
  visit_count bigint not null default 0 check (visit_count >= 0),
  primary key (visit_date, page)
);

alter table public.site_visit_daily enable row level security;
alter table public.site_page_daily enable row level security;
revoke all on public.site_visit_daily from anon, authenticated;
revoke all on public.site_page_daily from anon, authenticated;

create or replace function public.record_public_site_visit(p_page text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visit_date date := timezone('utc', now())::date;
begin
  if p_page not in ('/', '/catalogue', '/products', '/account', '/cart', '/enquiries', '/seller') then
    raise exception 'Invalid analytics page';
  end if;

  insert into public.site_visit_daily (visit_date, visit_count, updated_at)
  values (v_visit_date, 1, now())
  on conflict (visit_date) do update
    set visit_count = site_visit_daily.visit_count + 1,
        updated_at = now();

  insert into public.site_page_daily (visit_date, page, visit_count)
  values (v_visit_date, p_page, 1)
  on conflict (visit_date, page) do update
    set visit_count = site_page_daily.visit_count + 1;
end;
$$;

revoke all on function public.record_public_site_visit(text) from public, anon, authenticated;
grant execute on function public.record_public_site_visit(text) to service_role;
