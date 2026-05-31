create extension if not exists pgcrypto;

create table if not exists public.campaigns (
  id text primary key,
  name text not null,
  start_date date not null,
  end_date date not null,
  season text not null check (season in ('夏', '冬')),
  status text not null check (status in ('開催中', '終了', '準備中')),
  display_order integer not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date <= end_date)
);

create table if not exists public.campaign_rules (
  campaign_id text primary key references public.campaigns(id) on delete cascade,
  toilet_target_amount bigint not null default 3000000 check (toilet_target_amount >= 0),
  deodorant_reward_per_unit integer not null default 500 check (deodorant_reward_per_unit >= 0),
  ecoaqua_ranking_min_units integer not null default 2 check (ecoaqua_ranking_min_units >= 0)
);

create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  display_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_groups (
  id text primary key,
  name text not null,
  short_name text not null,
  category text not null check (category in ('toilet', 'deodorant', 'ecoaqua')),
  display_order integer not null default 0,
  active boolean not null default true
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  product_group_id text not null references public.product_groups(id),
  name text not null,
  variant_name text not null,
  list_price bigint not null default 0 check (list_price >= 0),
  custom_code_allowed boolean not null default false,
  display_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.toilet_reward_tiers (
  id bigint generated always as identity primary key,
  campaign_id text not null references public.campaigns(id) on delete cascade,
  min_amount bigint not null check (min_amount >= 0),
  max_amount bigint check (max_amount is null or max_amount >= min_amount),
  reward_amount integer not null check (reward_amount >= 0),
  display_order integer not null,
  unique (campaign_id, min_amount)
);

create table if not exists public.sales_records (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(id),
  staff_id uuid not null references public.staff(id),
  product_id uuid not null references public.products(id),
  sold_on date not null,
  quantity integer not null default 1 check (quantity > 0),
  product_code_snapshot text not null,
  product_name_snapshot text not null,
  variant_name_snapshot text not null,
  list_price_snapshot bigint not null check (list_price_snapshot >= 0),
  discount_rate numeric(5,2) check (discount_rate is null or discount_rate between 0 and 100),
  sales_amount bigint not null check (sales_amount >= 0),
  usage_period text not null check (usage_period in ('5年未満', '6〜9年', '10年以上')),
  replacement_reason text not null default '',
  notes text not null default '',
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sales_records_campaign_id_idx on public.sales_records(campaign_id);
create index if not exists sales_records_staff_id_idx on public.sales_records(staff_id);
create index if not exists sales_records_product_id_idx on public.sales_records(product_id);
create index if not exists sales_records_campaign_staff_idx on public.sales_records(campaign_id, staff_id);
create index if not exists sales_records_sold_on_idx on public.sales_records(sold_on);

insert into public.campaigns
  (id, name, start_date, end_date, season, status, display_order)
values
  ('2026_SUMMER', '2026 夏キャンペーン', '2026-06-01', '2026-08-31', '夏', '開催中', 1)
on conflict (id) do nothing;

insert into public.campaign_rules (campaign_id)
values ('2026_SUMMER')
on conflict (campaign_id) do nothing;

insert into public.staff (name, display_order)
values ('南', 1), ('新田', 2), ('徳重', 3)
on conflict (name) do nothing;

insert into public.product_groups (id, name, short_name, category, display_order)
values
  ('satis', 'サティス', 'サティス', 'toilet', 1),
  ('ameju', 'アメージュ', 'アメージュ', 'toilet', 2),
  ('pleat', 'プレアス', 'プレアス', 'toilet', 3),
  ('seat', 'シートタイプ', 'シート', 'toilet', 4),
  ('otherToilet', 'その他トイレ', 'その他', 'toilet', 5),
  ('deodorant', '脱臭カートリッジ', '脱臭', 'deodorant', 6),
  ('ecoaqua', 'エコアクアシャワー', 'エコアクア', 'ecoaqua', 7)
on conflict (id) do nothing;

insert into public.products
  (code, product_group_id, name, variant_name, list_price, custom_code_allowed, display_order)
values
  ('SATIS_S', 'satis', 'サティス', 'サティスSタイプ', 0, false, 1),
  ('SATIS_G', 'satis', 'サティス', 'サティスGタイプ', 342000, false, 2),
  ('SATIS_X', 'satis', 'サティス', 'サティスXタイプ', 0, false, 3),
  ('AMEJU_INTEGRATED', 'ameju', 'アメージュ', 'アメージュ一体型', 128000, false, 1),
  ('AMEJU_3SET', 'ameju', 'アメージュ', 'アメージュ三点式', 0, false, 2),
  ('PLEAT', 'pleat', 'プレアス', 'プレアス', 218000, false, 1),
  ('CW-PASSO', 'seat', 'シートタイプ', 'Passoシリーズ', 0, false, 1),
  ('CW-KA', 'seat', 'シートタイプ', 'KAシリーズ', 92000, false, 2),
  ('CW-KB', 'seat', 'シートタイプ', 'KBシリーズ', 0, false, 3),
  ('CW-VA', 'seat', 'シートタイプ', 'VAシリーズ', 0, false, 4),
  ('CW-OTHER', 'seat', 'シートタイプ', 'その他', 0, true, 5),
  ('TOILET-OTHER', 'otherToilet', 'その他', 'その他', 0, true, 1),
  ('CWA-23', 'deodorant', '脱臭カートリッジ', 'CWA-23', 3000, false, 1),
  ('CWA-29', 'deodorant', '脱臭カートリッジ', 'CWA-29', 3000, false, 2),
  ('CWA-33', 'deodorant', '脱臭カートリッジ', 'CWA-33', 3000, false, 3),
  ('CWA-342', 'deodorant', '脱臭カートリッジ', 'CWA-342', 3000, false, 4),
  ('SPA-U', 'ecoaqua', 'エコアクアシャワーSPA U', 'SPA U', 45000, false, 1),
  ('ECOAQUA-PLUS', 'ecoaqua', 'エコアクアplus', 'エコアクアplus', 38000, false, 2)
on conflict (code) do nothing;

insert into public.toilet_reward_tiers
  (campaign_id, min_amount, max_amount, reward_amount, display_order)
values
  ('2026_SUMMER', 500000, 799999, 2000, 1),
  ('2026_SUMMER', 800000, 1099999, 4000, 2),
  ('2026_SUMMER', 1100000, 1399999, 6000, 3),
  ('2026_SUMMER', 1400000, 1699999, 8000, 4),
  ('2026_SUMMER', 1700000, 1999999, 10000, 5),
  ('2026_SUMMER', 2000000, 2499999, 12000, 6),
  ('2026_SUMMER', 2500000, 2999999, 14000, 7),
  ('2026_SUMMER', 3000000, null, 16000, 8)
on conflict (campaign_id, min_amount) do nothing;

create or replace view public.v_staff_product_progress
with (security_invoker = true)
as
select
  c.id as campaign_id,
  s.id as staff_id,
  s.name as staff_name,
  pg.id as product_group_id,
  pg.name as product_group_name,
  pg.category,
  coalesce(sum(sr.quantity), 0)::integer as quantity,
  coalesce(sum(sr.sales_amount), 0)::bigint as sales_amount,
  coalesce(sum(sr.list_price_snapshot * sr.quantity), 0)::bigint as list_price_amount
from public.campaigns c
cross join public.staff s
cross join public.product_groups pg
left join public.products p on p.product_group_id = pg.id
left join public.sales_records sr
  on sr.campaign_id = c.id
  and sr.staff_id = s.id
  and sr.product_id = p.id
where s.active = true and pg.active = true
group by c.id, s.id, s.name, pg.id, pg.name, pg.category;

create or replace view public.v_staff_campaign_summary
with (security_invoker = true)
as
select
  c.id as campaign_id,
  s.id as staff_id,
  s.name as staff_name,
  coalesce(sum(sr.quantity) filter (where pg.category = 'toilet'), 0)::integer as toilet_quantity,
  coalesce(sum(sr.list_price_snapshot * sr.quantity) filter (where pg.category = 'toilet'), 0)::bigint as toilet_list_price_amount,
  coalesce(sum(sr.quantity) filter (where pg.category = 'deodorant'), 0)::integer as deodorant_quantity,
  coalesce(sum(sr.quantity) filter (where pg.category = 'deodorant'), 0)::integer
    * cr.deodorant_reward_per_unit as deodorant_reward,
  coalesce(sum(sr.quantity) filter (where pg.category = 'ecoaqua'), 0)::integer as ecoaqua_quantity,
  coalesce(sum(sr.sales_amount) filter (where pg.category = 'ecoaqua'), 0)::bigint as ecoaqua_sales_amount
from public.campaigns c
join public.campaign_rules cr on cr.campaign_id = c.id
cross join public.staff s
left join public.sales_records sr on sr.campaign_id = c.id and sr.staff_id = s.id
left join public.products p on p.id = sr.product_id
left join public.product_groups pg on pg.id = p.product_group_id
where s.active = true
group by c.id, s.id, s.name, cr.deodorant_reward_per_unit;

create or replace view public.v_ecoaqua_ranking
with (security_invoker = true)
as
select
  summary.*,
  rank() over (
    partition by summary.campaign_id
    order by summary.ecoaqua_quantity desc, summary.ecoaqua_sales_amount desc
  ) as ranking
from public.v_staff_campaign_summary summary
join public.campaign_rules cr on cr.campaign_id = summary.campaign_id
where summary.ecoaqua_quantity >= cr.ecoaqua_ranking_min_units;

alter table public.campaigns enable row level security;
alter table public.campaign_rules enable row level security;
alter table public.staff enable row level security;
alter table public.product_groups enable row level security;
alter table public.products enable row level security;
alter table public.toilet_reward_tiers enable row level security;
alter table public.sales_records enable row level security;

revoke all on public.campaigns from anon, authenticated;
revoke all on public.campaign_rules from anon, authenticated;
revoke all on public.staff from anon, authenticated;
revoke all on public.product_groups from anon, authenticated;
revoke all on public.products from anon, authenticated;
revoke all on public.toilet_reward_tiers from anon, authenticated;
revoke all on public.sales_records from anon, authenticated;
revoke all on public.v_staff_product_progress from anon, authenticated;
revoke all on public.v_staff_campaign_summary from anon, authenticated;
revoke all on public.v_ecoaqua_ranking from anon, authenticated;

grant all on public.campaigns to service_role;
grant all on public.campaign_rules to service_role;
grant all on public.staff to service_role;
grant all on public.product_groups to service_role;
grant all on public.products to service_role;
grant all on public.toilet_reward_tiers to service_role;
grant all on public.sales_records to service_role;
grant select on public.v_staff_product_progress to service_role;
grant select on public.v_staff_campaign_summary to service_role;
grant select on public.v_ecoaqua_ranking to service_role;
grant usage, select on all sequences in schema public to service_role;

select
  'setup completed' as message,
  (select count(*) from public.staff) as staff_count,
  (select count(*) from public.product_groups) as product_group_count,
  (select count(*) from public.products) as product_count,
  (select count(*) from public.toilet_reward_tiers) as reward_tier_count;
