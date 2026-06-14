create extension if not exists pgcrypto;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.institutions (
  id text primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  city text,
  contact text,
  team text,
  capacity integer not null default 0 check (capacity >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  institution_id text references public.institutions(id) on delete set null,
  parent_id uuid references public.profiles(id) on delete set null,
  name text not null default '',
  role text not null default 'institution'
    check (role in ('admin', 'trial_staff', 'order_staff', 'institution')),
  title text,
  can_manage_accounts boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.operations (
  id text primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  institution_id text not null references public.institutions(id) on delete cascade,
  template text not null,
  status text not null,
  owner text not null,
  planned_date date,
  deadline date,
  auto_quantity integer not null default 0 check (auto_quantity >= 0),
  manual_quantity integer check (manual_quantity >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.operation_results (
  id text primary key,
  operation_id text not null references public.operations(id) on delete cascade,
  institution_id text not null references public.institutions(id) on delete cascade,
  title text not null,
  status text not null,
  record_count integer not null default 0,
  verified_by text,
  ready_at date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.operation_uploads (
  id text primary key,
  operation_id text references public.operations(id) on delete cascade,
  institution_id text not null references public.institutions(id) on delete cascade,
  file_name text not null,
  file_type text not null,
  status text not null,
  uploaded_at date,
  verified_at date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id text primary key,
  operation_id text references public.operations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null,
  log_type text not null,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.setup_progress (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  step_id text not null,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (organization_id, step_id)
);

create index if not exists operations_institution_idx on public.operations(institution_id);
create index if not exists operations_status_idx on public.operations(status);
create index if not exists operations_deadline_idx on public.operations(deadline);
create index if not exists uploads_institution_idx on public.operation_uploads(institution_id);
create index if not exists results_institution_idx on public.operation_results(institution_id);
create index if not exists activity_operation_idx on public.activity_logs(operation_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

drop trigger if exists institutions_set_updated_at on public.institutions;
create trigger institutions_set_updated_at
before update on public.institutions
for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists operations_set_updated_at on public.operations;
create trigger operations_set_updated_at
before update on public.operations
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_name text;
  profile_role text;
  profile_title text;
  profile_institution_id text;
  profile_can_manage_accounts boolean;
begin
  profile_name := case
    when nullif(new.raw_user_meta_data ->> 'name', '') is not null
      then new.raw_user_meta_data ->> 'name'
    else split_part(new.email, '@', 1)
  end;

  profile_role := case
    when new.raw_user_meta_data ->> 'role' in ('admin', 'trial_staff', 'order_staff', 'institution')
      then new.raw_user_meta_data ->> 'role'
    else 'institution'
  end;

  profile_title := nullif(new.raw_user_meta_data ->> 'title', '');
  profile_institution_id := nullif(new.raw_user_meta_data ->> 'institution_id', '');
  profile_can_manage_accounts :=
    lower(new.raw_user_meta_data ->> 'can_manage_accounts') = 'true';

  insert into public.profiles (
    id,
    name,
    role,
    title,
    institution_id,
    can_manage_accounts
  )
  values (
    new.id,
    profile_name,
    profile_role,
    profile_title,
    profile_institution_id,
    profile_can_manage_accounts
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_institution_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select institution_id from public.profiles where id = auth.uid();
$$;

grant execute on function public.current_app_role() to authenticated;
grant execute on function public.current_institution_id() to authenticated;

alter table public.organizations enable row level security;
alter table public.institutions enable row level security;
alter table public.profiles enable row level security;
alter table public.operations enable row level security;
alter table public.operation_results enable row level security;
alter table public.operation_uploads enable row level security;
alter table public.activity_logs enable row level security;
alter table public.setup_progress enable row level security;

drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.current_app_role() = 'admin');

drop policy if exists "profiles_admin_write" on public.profiles;
create policy "profiles_admin_write"
on public.profiles for all
to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

drop policy if exists "organizations_authenticated_read" on public.organizations;
create policy "organizations_authenticated_read"
on public.organizations for select
to authenticated
using (true);

drop policy if exists "organizations_admin_write" on public.organizations;
create policy "organizations_admin_write"
on public.organizations for all
to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

drop policy if exists "institutions_role_read" on public.institutions;
create policy "institutions_role_read"
on public.institutions for select
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  or id = public.current_institution_id()
);

drop policy if exists "institutions_account_admin_write" on public.institutions;
create policy "institutions_account_admin_write"
on public.institutions for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and can_manage_accounts
  )
)
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and can_manage_accounts
  )
);

drop policy if exists "operations_role_read" on public.operations;
create policy "operations_role_read"
on public.operations for select
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  or institution_id = public.current_institution_id()
);

drop policy if exists "operations_internal_write" on public.operations;
create policy "operations_internal_write"
on public.operations for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "results_role_read" on public.operation_results;
create policy "results_role_read"
on public.operation_results for select
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  or institution_id = public.current_institution_id()
);

drop policy if exists "results_internal_write" on public.operation_results;
create policy "results_internal_write"
on public.operation_results for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "uploads_role_read" on public.operation_uploads;
create policy "uploads_role_read"
on public.operation_uploads for select
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  or institution_id = public.current_institution_id()
);

drop policy if exists "uploads_institution_insert" on public.operation_uploads;
create policy "uploads_institution_insert"
on public.operation_uploads for insert
to authenticated
with check (
  institution_id = public.current_institution_id()
  or public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
);

drop policy if exists "uploads_internal_update" on public.operation_uploads;
create policy "uploads_internal_update"
on public.operation_uploads for update
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "activity_internal_read" on public.activity_logs;
create policy "activity_internal_read"
on public.activity_logs for select
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "activity_authenticated_insert" on public.activity_logs;
create policy "activity_authenticated_insert"
on public.activity_logs for insert
to authenticated
with check (actor_id = auth.uid() or actor_id is null);

drop policy if exists "setup_admin_manage" on public.setup_progress;
create policy "setup_admin_manage"
on public.setup_progress for all
to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');
