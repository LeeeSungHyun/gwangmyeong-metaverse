-- Shared prayer request board for Gwangmyeong Metaverse
-- Run once in Supabase Dashboard -> SQL Editor.

create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  nickname varchar(12) not null check (char_length(btrim(nickname)) between 1 and 12),
  content varchar(240) not null check (char_length(btrim(content)) between 1 and 240),
  created_at timestamptz not null default now()
);

alter table public.prayer_requests enable row level security;

grant select, insert on table public.prayer_requests to anon, authenticated;

drop policy if exists "Anyone can read prayer requests" on public.prayer_requests;
create policy "Anyone can read prayer requests"
  on public.prayer_requests for select
  to anon, authenticated
  using (true);

drop policy if exists "Visitors can submit prayer requests" on public.prayer_requests;
create policy "Visitors can submit prayer requests"
  on public.prayer_requests for insert
  to anon, authenticated
  with check (
    char_length(btrim(nickname)) between 1 and 12
    and char_length(btrim(content)) between 1 and 240
  );

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'prayer_requests'
  ) then
    alter publication supabase_realtime add table public.prayer_requests;
  end if;
end $$;
