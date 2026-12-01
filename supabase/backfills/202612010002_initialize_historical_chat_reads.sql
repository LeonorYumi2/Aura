begin;

do $backfill$
declare
  -- Required: replace NULL with the confirmed activation timestamp, including offset.
  -- Format example only: timestamptz '2026-12-01 08:30:00-05:00'.
  cutoff constant timestamptz := null;
  inserted bigint;
begin
  if cutoff is null or not isfinite(cutoff) or cutoff > statement_timestamp() then
    raise exception 'Provide the confirmed activation timestamp (with timezone) as cutoff before running this migration.';
  end if;

  -- No earlier receipts existed. Treat only pre-cutoff incoming messages as
  -- historical, creating a receipt for the opposite participant.
  insert into public.chat_message_reads (user_id, message_id)
  select recipient.user_id, m.id
  from public.messages as m
  join public.conversations as c on c.id = m.conversation_id
  cross join lateral (
    values (
      case
        when m.sender_id = c.client_id then c.seller_id
        when m.sender_id = c.seller_id then c.client_id
      end
    )
  ) as recipient(user_id)
  where m.created_at < cutoff
    and recipient.user_id is not null
    and recipient.user_id <> m.sender_id
  on conflict (user_id, message_id) do nothing;

  get diagnostics inserted = row_count;
  raise notice 'Historical chat receipts inserted: % (strictly before %).', inserted, cutoff;
end;
$backfill$;

commit;
