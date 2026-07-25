-- GATEWAY catalog schema (Supabase / Postgres)
create extension if not exists pgcrypto;

create table if not exists endpoints (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  url text not null,
  method text not null default 'GET',
  operator_address text,
  category text,
  tags jsonb default '[]'::jsonb,
  price_usdc double precision,
  network text,
  source text,
  is_alive boolean not null default true,
  uptime_pct double precision default 100,
  avg_response_ms integer default 0,
  verified_count integer default 0,
  settled_count integer default 0,
  last_seen timestamptz,
  last_checked timestamptz,
  is_verified boolean not null default false,
  challenge_participant boolean not null default false,
  probe_proof text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (url, method)
);

create index if not exists endpoints_alive_idx on endpoints (is_alive);
create index if not exists endpoints_category_idx on endpoints (category);
create index if not exists endpoints_network_idx on endpoints (network);

create table if not exists discovery_queries (
  id uuid primary key default gen_random_uuid(),
  query_text text,
  category_filter text,
  results_returned integer,
  fee_paid_usdc double precision,
  agent_address text,
  created_at timestamptz not null default now()
);

create table if not exists index_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  found_count integer default 0,
  alive_count integer default 0,
  error text
);
