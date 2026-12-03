begin;

create table if not exists public.campaign_configurations (
  id uuid primary key default gen_random_uuid(),
  campaign_id text unique references public.campaigns(id),
  name text not null check (length(btrim(name)) > 0),
  season text not null check (season in ('夏', '冬')),
  start_date date not null,
  end_date date not null,
  catalog jsonb not null default '[]'::jsonb
    check (jsonb_typeof(catalog) = 'array'),
  overview jsonb not null default '[]'::jsonb
    check (jsonb_typeof(overview) = 'array'),
  rules jsonb not null default '{}'::jsonb
    check (jsonb_typeof(rules) = 'object'),
  pdf_path text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date <= end_date)
);

comment on column public.campaign_configurations.campaign_id is
  'NULL for drafts. Link to campaigns only when publishing.';

alter table public.campaign_configurations enable row level security;
revoke all on public.campaign_configurations from anon, authenticated;
grant select, insert, update on public.campaign_configurations to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campaign-documents', 'campaign-documents', false, 10000000, array['application/pdf'])
on conflict (id) do nothing;

commit;

select
  to_regclass('public.campaign_configurations') is not null as configuration_table_ready,
  exists (
    select 1 from storage.buckets where id = 'campaign-documents' and not public
  ) as private_pdf_bucket_ready;
