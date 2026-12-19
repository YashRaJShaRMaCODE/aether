-- Read-only share links: anyone with /s/<id> can read a chat its owner chose to share.
alter table public.conversations add column shared boolean not null default false;
create policy shared_conv on public.conversations for select to anon, authenticated using (shared);
create policy shared_msg on public.messages for select to anon, authenticated
  using (exists (select 1 from public.conversations c where c.id = conversation_id and c.shared));
