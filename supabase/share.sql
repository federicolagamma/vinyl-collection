-- Vinyl Collection: shared wishlist links. Run once in Supabase → SQL Editor → New query → Run.
-- Only you can create, change or delete your links. Anyone with a link can read
-- that one list (through get_share), but nobody can list or guess the others.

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
