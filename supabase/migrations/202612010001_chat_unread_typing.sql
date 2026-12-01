begin;

create table public.chat_message_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  primary key (user_id, message_id)
);

alter table public.chat_message_reads enable row level security;
revoke all on public.chat_message_reads from public, anon, authenticated;
grant select, insert on public.chat_message_reads to authenticated;

create policy chat_message_reads_select_own on public.chat_message_reads
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy chat_message_reads_insert_received on public.chat_message_reads
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.messages as m
      join public.conversations as c on c.id = m.conversation_id
      where m.id = message_id
        and m.sender_id <> (select auth.uid())
        and (select auth.uid()) in (c.client_id, c.seller_id)
    )
  );

alter publication supabase_realtime add table public.chat_message_reads;

create function public.list_my_chat_unread_counts()
returns table (conversation_id uuid, unread_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select m.conversation_id, count(*)
  from public.conversations as c
  join public.messages as m on m.conversation_id = c.id
  where (select auth.uid()) in (c.client_id, c.seller_id)
    and m.sender_id <> (select auth.uid())
    and not exists (
      select 1 from public.chat_message_reads as r
      where r.user_id = (select auth.uid()) and r.message_id = m.id
    )
  group by m.conversation_id
$$;

revoke all on function public.list_my_chat_unread_counts() from public, anon, authenticated;
grant execute on function public.list_my_chat_unread_counts() to authenticated;

-- Restrictive policies also constrain preexisting permissive policies for these topics.
-- Other topics keep their existing authorization.
create policy chat_typing_restrict_receive on realtime.messages
  as restrictive for select to anon, authenticated
  using (
    coalesce(realtime.topic(), '') not like 'aura-chat-typing:%'
    or (
      extension = 'broadcast'
      and exists (
        select 1 from public.conversations as c
        where 'aura-chat-typing:' || c.id::text = realtime.topic()
          and (select auth.uid()) in (c.client_id, c.seller_id)
      )
    )
  );

create policy chat_typing_restrict_send on realtime.messages
  as restrictive for insert to anon, authenticated
  with check (
    coalesce(realtime.topic(), '') not like 'aura-chat-typing:%'
    or (
      extension = 'broadcast'
      and exists (
        select 1 from public.conversations as c
        where 'aura-chat-typing:' || c.id::text = realtime.topic()
          and (select auth.uid()) in (c.client_id, c.seller_id)
      )
    )
  );

create policy chat_typing_allow_receive on realtime.messages
  for select to authenticated
  using (extension = 'broadcast' and realtime.topic() like 'aura-chat-typing:%');

create policy chat_typing_allow_send on realtime.messages
  for insert to authenticated
  with check (extension = 'broadcast' and realtime.topic() like 'aura-chat-typing:%');

commit;
