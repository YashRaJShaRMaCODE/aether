-- Aether schema. Every table is row-level secured; API-key requests go through the security-definer functions at the end.
create table public.allowed_emails (email text primary key, is_admin boolean not null default false, added_at timestamptz not null default now());

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null default 'New chat',
  model text not null default 'auto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create index on public.conversations (user_id, updated_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('user','assistant')),
  content jsonb not null,
  model text,
  created_at timestamptz not null default now());
create index on public.messages (conversation_id, created_at);

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  prefix text not null,
  hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz);
create index on public.api_keys (user_id);

create table public.usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  key_id uuid references public.api_keys on delete set null,
  source text not null check (source in ('chat','api')),
  model text,
  prompt_tokens int not null default 0,
  completion_tokens int not null default 0,
  created_at timestamptz not null default now());
create index on public.usage (user_id, created_at desc);

alter table public.allowed_emails enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.api_keys enable row level security;
alter table public.usage enable row level security;

create or replace function public.is_allowed() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.allowed_emails where email = lower(auth.jwt() ->> 'email')) $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.allowed_emails where email = lower(auth.jwt() ->> 'email') and is_admin) $$;

create policy own_conv on public.conversations for all to authenticated using (user_id = (select auth.uid()) and (select public.is_allowed())) with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy own_msg on public.messages for all to authenticated using (user_id = (select auth.uid()) and (select public.is_allowed())) with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy own_keys_read on public.api_keys for select to authenticated using (user_id = (select auth.uid()));
create policy own_keys_insert on public.api_keys for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy own_keys_revoke on public.api_keys for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_usage_read on public.usage for select to authenticated using (user_id = (select auth.uid()));
create policy own_usage_chat on public.usage for insert to authenticated with check (user_id = (select auth.uid()) and source = 'chat' and key_id is null);
create policy admin_allowed on public.allowed_emails for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy self_allowed on public.allowed_emails for select to authenticated using (email = lower((select auth.jwt()) ->> 'email'));

create or replace function public.use_api_key(p_hash text) returns table (key_id uuid, user_id uuid)
language sql security definer set search_path = '' as $$
  update public.api_keys k set last_used_at = now()
  where k.hash = p_hash and k.revoked_at is null
    and exists (select 1 from auth.users u join public.allowed_emails a on a.email = lower(u.email) where u.id = k.user_id)
  returning k.id, k.user_id $$;

create or replace function public.record_api_usage(p_hash text, p_model text, p_prompt int, p_completion int) returns void
language sql security definer set search_path = '' as $$
  insert into public.usage (user_id, key_id, source, model, prompt_tokens, completion_tokens)
  select k.user_id, k.id, 'api', left(p_model, 200), greatest(coalesce(p_prompt,0),0), greatest(coalesce(p_completion,0),0)
  from public.api_keys k where k.hash = p_hash and k.revoked_at is null $$;

create or replace function public.revoke_member_keys(p_email text) returns void
language sql security definer set search_path = '' as $$
  update public.api_keys set revoked_at = now()
  where public.is_admin() and revoked_at is null
    and user_id in (select id from auth.users where lower(email) = lower(p_email)) $$;

revoke all on function public.use_api_key(text), public.record_api_usage(text,text,int,int), public.revoke_member_keys(text) from public;
grant execute on function public.use_api_key(text), public.record_api_usage(text,text,int,int) to anon, authenticated;
grant execute on function public.revoke_member_keys(text) to authenticated;

-- First admin. Replace with your own email.
-- insert into public.allowed_emails (email, is_admin) values ('you@example.com', true);

-- Supabase grants anon EXECUTE by default; only the two key functions are meant for it (each needs the key's hash).
revoke execute on function public.revoke_member_keys(text) from anon;
revoke execute on function public.is_admin(), public.is_allowed() from anon;
