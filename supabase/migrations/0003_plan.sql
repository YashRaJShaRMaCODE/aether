-- Astra's plan. Free has no end; Pro has an end date. Nobody can write their own plan: only the two functions below do.
create table public.plans (
  user_id uuid primary key references auth.users on delete cascade,
  pro_until timestamptz not null,
  trial boolean not null default true,
  started_at timestamptz not null default now());

-- One open request and one "why not" per person, so the table can't be flooded.
create table public.plan_notes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  email text not null default lower(auth.jwt() ->> 'email'),
  kind text not null check (kind in ('upgrade','why_not')),
  text text not null default '' check (length(text) <= 500),
  created_at timestamptz not null default now(),
  primary key (user_id, kind));

alter table public.plans enable row level security;
alter table public.plan_notes enable row level security;
revoke all on public.plans, public.plan_notes from anon, authenticated;
grant select on public.plans, public.plan_notes to authenticated;
grant insert (kind, text), update (kind, text) on public.plan_notes to authenticated;
create policy own_plan on public.plans for select to authenticated using (user_id = (select auth.uid()));
create policy read_note on public.plan_notes for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy add_note on public.plan_notes for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy edit_note on public.plan_notes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The app asks with its key. The first time it does, 14 days of Pro begin, once per person.
create or replace function public.astra_plan(p_hash text) returns table (pro_until timestamptz, trial boolean)
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select k.user_id into uid from public.api_keys k
    join auth.users u on u.id = k.user_id join public.allowed_emails a on a.email = lower(u.email)
    where k.hash = p_hash and k.revoked_at is null;
  if uid is null then return; end if;
  insert into public.plans (user_id, pro_until) values (uid, now() + interval '14 days') on conflict do nothing;
  return query select p.pro_until, p.trial from public.plans p where p.user_id = uid;
end $$;

-- Admin adds days on top of what is left. False when nobody has signed in with that email.
create or replace function public.grant_pro(p_email text, p_days int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not public.is_admin() or p_days is null or p_days not between 1 and 400 then return false; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(p_email);
  if uid is null then return false; end if;
  insert into public.plans as p (user_id, pro_until, trial) values (uid, now() + make_interval(days => p_days), false)
    on conflict (user_id) do update set pro_until = greatest(p.pro_until, now()) + make_interval(days => p_days), trial = false;
  delete from public.plan_notes n where n.user_id = uid and n.kind = 'upgrade';
  return true;
end $$;

revoke all on function public.astra_plan(text), public.grant_pro(text, int) from public, anon, authenticated;
grant execute on function public.astra_plan(text) to anon, authenticated;
grant execute on function public.grant_pro(text, int) to authenticated;
