alter table public.categories
  add column if not exists sort_order integer not null default 0;

with ranked_categories as (
  select id, row_number() over (order by created_at, name) as position
  from public.categories
)
update public.categories category
set sort_order = ranked_categories.position
from ranked_categories
where category.id = ranked_categories.id
  and category.sort_order = 0;

create index if not exists categories_active_position_idx
  on public.categories(is_active, sort_order, name);
