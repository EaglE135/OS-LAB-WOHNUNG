-- =============================================================
-- Wohnung Admin OS V10 — Supabase schema (con email + portales + Telegram)
-- =============================================================

create extension if not exists "pgcrypto";

-- =============================================================
-- TABLA: listings
-- =============================================================
create table if not exists public.listings (
  id                uuid          primary key default gen_random_uuid(),
  user_id           uuid          not null references auth.users(id) on delete cascade,

  external_id       text,
  portal            text          not null default 'unknown',
  portal_id         text,                              -- id interno del portal (ej. 'immoscout24')
  url               text,

  title             text          not null default 'untitled',
  address           text,
  city              text,

  warm_rent         numeric,
  cold_rent         numeric,
  size_m2           numeric,
  rooms             numeric,
  distance_km       numeric,
  listing_age_days  integer       default 0,
  repost_count      integer       default 0,

  action_status     text          not null default 'NEW'
    check (action_status in ('NEW','REVIEW','SHORTLIST','CONTACTED','VIEWING','NEGOTIATION','REJECTED')),
  notes             text          default '',
  priority          integer       default 0,
  hidden            boolean       not null default false,

  score             integer       default 0,
  fingerprint       text,
  source_email_id   text,                              -- id del email del que se extrajo
  created_at        timestamptz   not null default now(),
  updated_at        timestamptz   not null default now()
);

create index if not exists listings_user_id_idx           on public.listings(user_id);
create index if not exists listings_action_status_idx     on public.listings(user_id, action_status);
create index if not exists listings_fingerprint_idx       on public.listings(user_id, fingerprint);
create index if not exists listings_updated_at_idx        on public.listings(user_id, updated_at desc);
create index if not exists listings_portal_id_idx         on public.listings(user_id, portal_id);

-- =============================================================
-- TABLA: user_preferences
-- =============================================================
create table if not exists public.user_preferences (
  user_id       uuid          primary key references auth.users(id) on delete cascade,
  city          text          default 'Alzenau',
  radius_km     integer       default 25,
  min_rent      integer       default 600,
  max_rent      integer       default 1200,
  min_size      integer       default 35,
  max_size      integer       default 75,
  min_rooms     numeric       default 2,
  max_rooms     numeric       default 4,
  max_results   integer       default 50,
  updated_at    timestamptz   not null default now()
);

-- =============================================================
-- TABLA: email_accounts (IMAP credentials, encriptadas)
-- =============================================================
create table if not exists public.email_accounts (
  user_id            uuid          primary key references auth.users(id) on delete cascade,
  email              text          not null,
  imap_host          text          default 'imap.gmail.com',
  imap_port          integer       default 993,
  imap_password_enc  text          not null,           -- app password encriptada
  status             text          not null default 'pending'
                                   check (status in ('pending','connected','error')),
  last_check_at      timestamptz,
  last_error         text,
  created_at         timestamptz   not null default now(),
  updated_at         timestamptz   not null default now()
);

-- =============================================================
-- TABLA: portal_configurations
-- =============================================================
create table if not exists public.portal_configurations (
  user_id              uuid          not null references auth.users(id) on delete cascade,
  portal_id            text          not null,
  is_configured        boolean       not null default false,
  configured_at        timestamptz,
  last_listing_at      timestamptz,
  total_listings       integer       default 0,
  notes                text          default '',
  primary key (user_id, portal_id)
);

-- =============================================================
-- TABLA: telegram_settings
-- =============================================================
create table if not exists public.telegram_settings (
  user_id               uuid          primary key references auth.users(id) on delete cascade,
  bot_token_enc         text,
  chat_id               text,
  min_score             integer       default 80,
  enabled               boolean       not null default false,
  updated_at            timestamptz   not null default now()
);

-- =============================================================
-- TABLA: email_parse_errors
-- =============================================================
create table if not exists public.email_parse_errors (
  id              uuid          primary key default gen_random_uuid(),
  user_id         uuid          not null references auth.users(id) on delete cascade,
  portal_id       text,
  email_subject   text,
  email_from      text,
  raw_body        text,
  error_message   text,
  created_at      timestamptz   not null default now()
);
create index if not exists email_parse_errors_user_idx on public.email_parse_errors(user_id, created_at desc);

-- =============================================================
-- TRIGGER: updated_at automático
-- =============================================================
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at_listings           on public.listings;
create trigger set_updated_at_listings           before update on public.listings           for each row execute function public.tg_set_updated_at();

drop trigger if exists set_updated_at_user_preferences   on public.user_preferences;
create trigger set_updated_at_user_preferences   before update on public.user_preferences   for each row execute function public.tg_set_updated_at();

drop trigger if exists set_updated_at_email_accounts     on public.email_accounts;
create trigger set_updated_at_email_accounts     before update on public.email_accounts     for each row execute function public.tg_set_updated_at();

drop trigger if exists set_updated_at_telegram_settings  on public.telegram_settings;
create trigger set_updated_at_telegram_settings  before update on public.telegram_settings  for each row execute function public.tg_set_updated_at();

-- =============================================================
-- TRIGGER: auto-crear preferencias al registrarse
-- =============================================================
create or replace function public.tg_create_user_preferences()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_preferences (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.tg_create_user_preferences();

-- =============================================================
-- LIMPIEZA AUTOMÁTICA: ofertas rechazadas y antiguas
-- =============================================================
create or replace function public.cleanup_old_listings()
returns void
language plpgsql
security definer
as $$
begin
  delete from public.listings
   where action_status = 'REJECTED'
     and updated_at < now() - interval '60 days';
end;
$$;

-- =============================================================
-- ROW LEVEL SECURITY
-- =============================================================
alter table public.listings              enable row level security;
alter table public.user_preferences      enable row level security;
alter table public.email_accounts        enable row level security;
alter table public.portal_configurations enable row level security;
alter table public.telegram_settings     enable row level security;
alter table public.email_parse_errors    enable row level security;

-- Policies para listings
drop policy if exists "listings_all_own" on public.listings;
create policy "listings_all_own" on public.listings for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies para user_preferences
drop policy if exists "prefs_all_own" on public.user_preferences;
create policy "prefs_all_own" on public.user_preferences for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies para email_accounts
drop policy if exists "email_all_own" on public.email_accounts;
create policy "email_all_own" on public.email_accounts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies para portal_configurations
drop policy if exists "portal_all_own" on public.portal_configurations;
create policy "portal_all_own" on public.portal_configurations for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies para telegram_settings
drop policy if exists "telegram_all_own" on public.telegram_settings;
create policy "telegram_all_own" on public.telegram_settings for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies para email_parse_errors
drop policy if exists "errors_all_own" on public.email_parse_errors;
create policy "errors_all_own" on public.email_parse_errors for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =============================================================
-- REALTIME
-- =============================================================
do $$
begin
  begin
    alter publication supabase_realtime add table public.listings;
  exception when duplicate_object then null; end;

  begin
    alter publication supabase_realtime add table public.user_preferences;
  exception when duplicate_object then null; end;

  begin
    alter publication supabase_realtime add table public.email_accounts;
  exception when duplicate_object then null; end;

  begin
    alter publication supabase_realtime add table public.portal_configurations;
  exception when duplicate_object then null; end;
end$$;

-- =============================================================
-- Fin del schema
-- =============================================================
