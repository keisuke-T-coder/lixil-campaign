alter table public.sales_records
  drop column if exists years_in_use;

alter table public.sales_records
  add column if not exists usage_period text;

alter table public.sales_records
  drop constraint if exists sales_records_usage_period_check;

alter table public.sales_records
  add constraint sales_records_usage_period_check
  check (usage_period in ('5年未満', '6〜9年', '10年以上'));

alter table public.sales_records
  alter column usage_period set not null;

select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'sales_records'
  and column_name = 'usage_period';
