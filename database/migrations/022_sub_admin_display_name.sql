-- Optional internal label for identifying delegated admin accounts.
-- Existing profile names and account credentials remain unchanged.
alter table public.profiles
  add column if not exists sub_admin_label text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_sub_admin_label_length'
  ) then
    alter table public.profiles
      add constraint profiles_sub_admin_label_length
      check (sub_admin_label is null or char_length(btrim(sub_admin_label)) between 1 and 80);
  end if;
end;
$$;
