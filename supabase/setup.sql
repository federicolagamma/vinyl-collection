-- Vinyl Collection: run this once in Supabase → SQL Editor → New query → Run.
-- Every row belongs to one user and nobody else can read or change it.

create table if not exists public.items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('record', 'wish', 'setting')),
  data jsonb,
  deleted boolean not null default false,
  client_updated_at bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists items_user_updated on public.items (user_id, updated_at);

-- The server decides the time, so devices never disagree about order.
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists items_touch on public.items;
create trigger items_touch before insert or update on public.items
for each row execute function public.touch_updated_at();

alter table public.items enable row level security;

drop policy if exists "own rows: select" on public.items;
drop policy if exists "own rows: insert" on public.items;
drop policy if exists "own rows: update" on public.items;
drop policy if exists "own rows: delete" on public.items;
create policy "own rows: select" on public.items for select to authenticated using (user_id = auth.uid());
create policy "own rows: insert" on public.items for insert to authenticated with check (user_id = auth.uid());
create policy "own rows: update" on public.items for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows: delete" on public.items for delete to authenticated using (user_id = auth.uid());

-- Private bucket for your own photos (signed copies, special covers).
insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "own photos: read" on storage.objects;
drop policy if exists "own photos: write" on storage.objects;
drop policy if exists "own photos: update" on storage.objects;
drop policy if exists "own photos: delete" on storage.objects;
create policy "own photos: read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos: write" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos: update" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Shared wishlist links (also in share.sql).

create table if not exists public.shares (
  id text primary key check (length(id) >= 16),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.shares enable row level security;

drop policy if exists "own shares" on public.shares;
create policy "own shares" on public.shares for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.get_share(share_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data || jsonb_build_object('updated_at', updated_at) from public.shares where id = share_id
$$;

revoke all on function public.get_share(text) from public;
grant execute on function public.get_share(text) to anon, authenticated;
