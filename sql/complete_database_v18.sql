-- ============================================================================
-- KULB FOUNDATION — COMPLETE SUPABASE / POSTGRESQL SCHEMA & SEED (v18)
-- Run this entire SQL script in your Supabase SQL Editor (New Query -> Run).
-- Fixes UUID vs Text ID mismatches, adds requester_area, sets donations_count
-- default to 0, and configures Row-Level Security (RLS) policies so all data
-- stores and syncs reliably from the web application.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Drop existing tables cleanly so recreated schema has exact columns & types
drop table if exists public.event_volunteers cascade;
drop table if exists public.blood_requests cascade;
drop table if exists public.donors cascade;
drop table if exists public.blood_appeals cascade;
drop table if exists public.events cascade;
drop table if exists public.achievements cascade;
drop table if exists public.affiliations cascade;
drop table if exists public.team_members cascade;
drop table if exists public.admin_change_requests cascade;
drop table if exists public.admins cascade;
drop table if exists public.system_settings cascade;

-- 1. ADMINS TABLE (First Admin Master ID 236505 + Sub-Admin Governance)
create table public.admins (
  id text primary key default gen_random_uuid()::text,
  admin_id_code text unique,
  email text unique not null,
  password_hash text not null,
  role text default 'sub_admin',
  status text default 'pending',
  created_at timestamptz default now()
);

-- 2. ADMIN CHANGE REQUESTS (Maker-Checker Queue for Sub-Admins)
create table public.admin_change_requests (
  id text primary key default gen_random_uuid()::text,
  sub_admin_email text not null,
  action_type text not null,
  target_table text not null,
  record_id text,
  payload_json jsonb not null default '{}'::jsonb,
  status text default 'pending',
  created_at timestamptz default now()
);

-- 3. BLOOD APPEALS (Hospitals, Foundations & NGOs Bulk Collection Campaigns)
create table public.blood_appeals (
  id text primary key default gen_random_uuid()::text,
  organization_type text default 'Hospital',
  patient_name text not null,
  hospital text not null,
  blood_group text not null,
  required_units int not null default 1,
  donated_units int not null default 0,
  remaining_units int not null default 1,
  urgency text default 'Critical',
  contact_person text not null,
  status text default 'active',
  show_on_public boolean default true,
  share_enabled boolean default true,
  created_at timestamptz default now()
);

-- 4. VOLUNTARY DONORS (Default donations_count = 0; typed/selected area)
create table public.donors (
  id text primary key default gen_random_uuid()::text,
  full_name text not null,
  blood_group text not null,
  city text default 'Gujranwala',
  area text not null,
  last_donation_date text,
  status text default 'available',
  is_verified boolean default true,
  show_on_public boolean default true,
  phone text not null,
  cnic text not null,
  email text not null,
  donations_count int not null default 0,
  created_at timestamptz default now()
);

-- 5. BLOOD REQUESTS (Includes requester_area, matched donors & completion info)
create table public.blood_requests (
  id text primary key default gen_random_uuid()::text,
  request_number text unique not null,
  request_source text default 'individual',
  donor_id text,
  assigned_donor_ids jsonb default '[]'::jsonb,
  requester_name text not null,
  requester_area text not null default '',
  patient_name text not null,
  blood_group text not null,
  units_needed int not null default 1,
  hospital text not null,
  urgency text default 'Critical',
  phone text not null,
  email text default '',
  notes text default '',
  status text default 'pending',
  admin_allowed boolean default false,
  visible_fields_json jsonb default '{"donorName":true,"donorArea":true,"donorPhone":true,"donorEmail":false,"donorCnic":false,"hospital":true}'::jsonb,
  admin_notes text default '',
  completed_by text,
  completed_at timestamptz,
  created_at timestamptz default now()
);

-- 6. EVENTS (Upcoming Blood Drives & Completed Past Events Showcase)
create table public.events (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  location text not null,
  event_date text not null,
  time_slot text not null,
  total_slots int not null default 20,
  booked_slots int default 0,
  status text default 'upcoming',
  show_on_public boolean default true,
  summary text default '',
  units_collected int default 0,
  volunteers_count int default 0,
  blood_breakdown_json jsonb default '{}'::jsonb,
  photos_json jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- 7. EVENT VOLUNTEERS
create table public.event_volunteers (
  id text primary key default gen_random_uuid()::text,
  event_id text,
  full_name text not null,
  phone text not null,
  address text not null,
  cnic text not null,
  email text not null,
  created_at timestamptz default now()
);

-- 8. ACHIEVEMENTS & AWARDS
create table public.achievements (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  category text default 'Civic Award',
  year text not null,
  issuer text not null,
  description text not null,
  show_on_public boolean default true,
  created_at timestamptz default now()
);

-- 9. AFFILIATED HOSPITALS, FOUNDATIONS & NGOS
create table public.affiliations (
  id text primary key default gen_random_uuid()::text,
  organization_type text default 'Hospital',
  name text not null,
  partnership_role text not null,
  location text not null,
  contact_info text default '',
  show_on_public boolean default true,
  created_at timestamptz default now()
);

-- 10. EXECUTIVE TEAM MEMBERS
create table public.team_members (
  id text primary key default gen_random_uuid()::text,
  full_name text not null,
  designation text not null,
  department text default 'Executive Leadership',
  bio text default '',
  photo_url text default '',
  self_units_donated int not null default 0,
  display_order int default 1,
  show_on_public boolean default true,
  created_at timestamptz default now()
);

-- 11. SYSTEM SETTINGS
create table public.system_settings (
  id int primary key default 1,
  supabase_url text,
  supabase_key text,
  storage_used_mb numeric default 0,
  storage_limit_mb numeric default 500,
  updated_at timestamptz default now()
);

-- Enable Row-Level Security (RLS) with open CRUD policies for Supabase Anon/Auth REST API
do $$
declare
  t text;
begin
  foreach t in array array[
    'admins','admin_change_requests','blood_appeals','donors','blood_requests',
    'events','event_volunteers','achievements','affiliations','team_members','system_settings'
  ]
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "Allow full public access on %I" on public.%I;', t, t);
    execute format('create policy "Allow full public access on %I" on public.%I for all using (true) with check (true);', t, t);
  end loop;
end $$;

-- Seed Master First Admin (ID: 236505)
insert into public.admins (id, admin_id_code, email, password_hash, role, status)
values ('adm-1', '236505', 'firstadmin@kulbfoundation.org', 'AhmadRaza123@', 'first_admin', 'approved')
on conflict (admin_id_code) do nothing;

-- Seed Founding Executive Leadership Team
insert into public.team_members (id, full_name, designation, department, bio, photo_url, self_units_donated, display_order, show_on_public)
values
  ('team-1', 'Ahmad Raza', 'CEO & Founder', 'Executive Leadership', 'Founder and Chief Executive Officer leading humanitarian blood donation operations, hospital alliances, and emergency response across Gujranwala.', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80', 14, 1, true),
  ('team-2', 'Qasim Abdullah', 'Operational Head', 'Operations & Field Logistics', 'Oversees emergency blood dispatch, donor verification, blood camp logistics, and real-time hospital coordination.', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80', 11, 2, true),
  ('team-3', 'Muhammad Ahmad Bukhari', 'Public Relations Head', 'Communications & Outreach', 'Leads community blood awareness campaigns, university blood drives, media relations, and institutional outreach.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80', 9, 3, true),
  ('team-4', 'Muhammad Amir', 'Financial Head', 'Finance & Transparency', 'Manages foundation treasury, medical camp budgeting, donor welfare funds, and transparent financial governance.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', 8, 4, true)
on conflict (id) do nothing;

-- 13. AUTOMATIC 2-MONTH (60-DAY) DONOR COOLDOWN TRIGGER
update public.donors
set status = case
  when last_donation_date is null or trim(last_donation_date) = '' then 'available'
  when (current_date - (substring(last_donation_date from 1 for 10))::date) >= 60 then 'available'
  else 'time_bound'
end;

create or replace function public.sync_donor_2month_status()
returns trigger
language plpgsql
as $$
declare
  v_days integer;
begin
  if new.last_donation_date is null or trim(new.last_donation_date) = '' then
    new.status := 'available';
  else
    v_days := current_date - (substring(new.last_donation_date from 1 for 10))::date;
    if v_days >= 60 then
      new.status := 'available';
    else
      new.status := 'time_bound';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_donor_2month_status on public.donors;
create trigger trg_sync_donor_2month_status
before insert or update of last_donation_date on public.donors
for each row
execute function public.sync_donor_2month_status();
