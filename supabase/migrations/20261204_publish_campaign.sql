begin;

create or replace function public.publish_campaign_draft(draft_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  draft public.campaign_configurations%rowtype;
  target_id text;
  today date := (now() at time zone 'Asia/Tokyo')::date;
begin
  select * into strict draft
    from public.campaign_configurations where id = draft_id for update;

  if draft.campaign_id is not null then
    return draft.campaign_id;
  end if;

  if jsonb_array_length(draft.catalog) = 0 or exists (
    select 1 from jsonb_array_elements(draft.catalog) as entry
    where jsonb_typeof(entry->'price') is distinct from 'number'
  ) then
    raise exception 'The catalog needs at least one product and confirmed prices.';
  end if;

  target_id := draft.id::text;
  insert into public.campaigns (id, name, start_date, end_date, season, status)
  values (target_id, draft.name, draft.start_date, draft.end_date, draft.season,
    case when today < draft.start_date then '準備中'
         when today > draft.end_date then '終了'
         else '開催中' end);

  insert into public.campaign_rules (campaign_id) values (target_id);
  update public.campaign_configurations
    set campaign_id = target_id, updated_at = now() where id = draft_id;
  return target_id;
end;
$$;

revoke all on function public.publish_campaign_draft(uuid) from public, anon, authenticated;
grant execute on function public.publish_campaign_draft(uuid) to service_role;

commit;
