begin;
alter table public.campaigns add column if not exists archived_at timestamptz;

create or replace function public.edit_published_campaign(target_id text, changes jsonb)
returns text
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Tokyo')::date;
  starts date := (changes->>'start_date')::date;
  ends date := (changes->>'end_date')::date;
begin
  update public.campaigns set name = changes->>'name', season = changes->>'season',
    start_date = starts, end_date = ends, updated_at = now(),
    status = case when today < starts then '準備中' when today > ends then '終了' else '開催中' end
    where id = target_id and archived_at is null;
  if not found then raise exception 'Campaign not found'; end if;

  insert into public.campaign_configurations (campaign_id, name, season, start_date, end_date, catalog, overview, pdf_path)
    values (target_id, changes->>'name', changes->>'season', starts, ends,
            changes->'catalog', changes->'overview', changes->>'pdf_path')
    on conflict (campaign_id) do update set
      name = excluded.name, season = excluded.season, start_date = excluded.start_date, end_date = excluded.end_date,
      catalog = excluded.catalog, overview = excluded.overview, pdf_path = excluded.pdf_path, updated_at = now();
  return target_id;
end;
$$;
revoke all on function public.edit_published_campaign(text, jsonb) from public, anon, authenticated;
grant execute on function public.edit_published_campaign(text, jsonb) to service_role;
commit;
