-- ============================================================================
-- Roomside — Multi-Doctor Platform Schema (Admin-Issued Accounts + 1-Device Lock
--            + Per-Doctor AI Token Telemetry + Isolated Patient & Visits EMR)
-- Powered by ASER HAMADA
-- ============================================================================

-- 1. Automatic updated_at trigger function (security hardened: fixed search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Doctor Accounts (Created ONLY by Admin; permanently bound to 1 device on first login)
create table if not exists public.doctor_accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  is_active boolean not null default true,
  profile_completed boolean not null default false,
  full_name_en text not null default '',
  full_name_ar text not null default '',
  specialty_en text not null default '',
  specialty_ar text not null default '',
  clinic_name text not null default '',
  photo_data_url text not null default '',
  bound_device_id text,
  bound_device_label text not null default '',
  bound_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Doctor Active Login Days (exact calendar days each doctor used Roomside)
create table if not exists public.doctor_login_days (
  doctor_id uuid not null references public.doctor_accounts(id) on delete cascade,
  login_date date not null default current_date,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (doctor_id, login_date)
);

-- 4. Per-Doctor AI Token & Request Telemetry (logged from real Gemini usageMetadata)
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctor_accounts(id) on delete cascade,
  endpoint text not null check (endpoint in ('live', 'analyze', 'ask', 'translate')),
  model_used text not null default '',
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  total_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Recreate Patients & Visits referencing doctor_accounts(id) for full multi-doctor isolation
drop table if exists public.visits cascade;
drop table if exists public.patients cascade;

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctor_accounts(id) on delete cascade,
  full_name text not null,
  address text not null default '',
  age smallint check (age is null or (age >= 0 and age <= 130)),
  occupation text not null default '',
  marital_status text not null default '',
  special_habits text not null default '',
  gender text check (gender is null or gender in ('male', 'female')),
  phone text not null default '',
  complaint text not null default '',
  blood_pressure text not null default '',
  temperature text not null default '',
  weight text not null default '',
  aus text not null default '',
  echo text not null default '',
  other_imaging text not null default '',
  lab text not null default '',
  past_hx text not null default '',
  chronic_conditions text not null default '',
  allergies text not null default '',
  current_medications text not null default '',
  surgical_history text not null default '',
  diagnosis text not null default '',
  next_visit text not null default '',
  notes text not null default '',
  source_file text,
  search_text text generated always as (
    public.normalize_arabic_search(
      full_name || ' ' || address || ' ' || phone || ' ' || diagnosis || ' ' || past_hx
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid not null references public.doctor_accounts(id) on delete cascade,
  visit_date date not null default current_date,
  chief_complaint text not null default '',
  conclusion text not null default '',
  blood_pressure text not null default '',
  temperature text not null default '',
  weight text not null default '',
  aus text not null default '',
  echo text not null default '',
  other_imaging text not null default '',
  previous_inv text not null default '',
  lab text not null default '',
  lab_panel jsonb not null default '{}'::jsonb,
  diagnosis text not null,
  labs_and_imaging text not null default '',
  previous_ttt text not null default '',
  prescribed_medications text not null default '',
  requested_inv text not null default '',
  next_visit text not null default '',
  doctor_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Performance Indexes
create index if not exists idx_doctor_accounts_username
  on public.doctor_accounts (username);

create index if not exists idx_ai_usage_doctor_created
  on public.ai_usage_logs (doctor_id, created_at desc);

create index if not exists idx_doctor_login_days_doctor_date
  on public.doctor_login_days (doctor_id, login_date desc);

create index if not exists idx_patients_doctor_updated
  on public.patients (doctor_id, updated_at desc);

create unique index if not exists idx_patients_doctor_source_file
  on public.patients (doctor_id, source_file) where source_file is not null;

create index if not exists idx_patients_search_trgm
  on public.patients using gin (search_text gin_trgm_ops);

create index if not exists idx_patients_search_prefix
  on public.patients (doctor_id, search_text text_pattern_ops);

create index if not exists idx_visits_patient_date
  on public.visits (patient_id, visit_date desc, created_at desc);

create index if not exists idx_visits_doctor_date
  on public.visits (doctor_id, visit_date desc, created_at desc);

-- 7. Automatic updated_at triggers
drop trigger if exists trg_doctor_accounts_updated_at on public.doctor_accounts;
create trigger trg_doctor_accounts_updated_at
  before update on public.doctor_accounts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_patients_updated_at on public.patients;
create trigger trg_patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

drop trigger if exists trg_visits_updated_at on public.visits;
create trigger trg_visits_updated_at
  before update on public.visits
  for each row execute function public.set_updated_at();

-- 8. Maximum Security: Enable RLS & REVOKE ALL from anon/authenticated
--    (All access goes strictly through our signed-cookie, device-locked Next.js server routes!)
alter table public.doctor_accounts enable row level security;
alter table public.doctor_login_days enable row level security;
alter table public.ai_usage_logs enable row level security;
alter table public.patients enable row level security;
alter table public.visits enable row level security;

revoke all on public.doctor_accounts from anon, authenticated;
revoke all on public.doctor_login_days from anon, authenticated;
revoke all on public.ai_usage_logs from anon, authenticated;
revoke all on public.patients from anon, authenticated;
revoke all on public.visits from anon, authenticated;
