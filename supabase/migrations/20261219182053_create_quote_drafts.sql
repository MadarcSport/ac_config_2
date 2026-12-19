create table public.quote_drafts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and draft @> '{"version":1}'),
  proposal jsonb check (proposal is null or jsonb_typeof(proposal) = 'object')
);
create index quote_drafts_owner_updated_idx on public.quote_drafts (owner_id, updated_at desc);
alter table public.quote_drafts enable row level security;
revoke all on public.quote_drafts from anon, authenticated;
grant select on public.quote_drafts to authenticated;
grant insert (id, draft, proposal), update (draft, proposal) on public.quote_drafts to authenticated;
create policy "Owners read their drafts" on public.quote_drafts for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owners create drafts" on public.quote_drafts for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owners update their drafts" on public.quote_drafts for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create function public.touch_quote_draft_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger quote_drafts_set_updated_at before update on public.quote_drafts
for each row execute function public.touch_quote_draft_updated_at();
