-- Dedicated Nepali Imposter project. Browser roles cannot read or write any room data.
create table public.imposter_rooms (
  code text primary key check (code ~ '^[A-Z2-9]{6}$'),
  revision bigint not null default 0 check (revision >= 0),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  expires_at timestamptz not null default (now() + interval '12 hours'),
  created_at timestamptz not null default now()
);
alter table public.imposter_rooms enable row level security;
revoke all on table public.imposter_rooms from public, anon, authenticated;
grant select, insert, update, delete on table public.imposter_rooms to service_role;
create index imposter_rooms_expiry on public.imposter_rooms(expires_at);
