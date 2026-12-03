begin;

alter table public.campaigns
  drop constraint if exists campaigns_season_check,
  add constraint campaigns_season_check check (season in ('春', '夏', '秋', '冬'));

alter table public.campaign_configurations
  drop constraint if exists campaign_configurations_season_check,
  add constraint campaign_configurations_season_check check (season in ('春', '夏', '秋', '冬'));

commit;
