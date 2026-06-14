create table if not exists public.crm_accounts (
  id uuid primary key default gen_random_uuid(),
  institution_id text references public.institutions(id) on delete set null,
  name text not null,
  segment text not null default 'Okul',
  status text not null default 'Aday'
    check (status in ('Aday', 'Aktif', 'Pasif')),
  owner text,
  phone text,
  email text,
  city text,
  source text,
  next_action_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crm_contacts (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.crm_accounts(id) on delete cascade,
  name text not null,
  title text,
  phone text,
  email text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crm_interactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.crm_accounts(id) on delete cascade,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  interaction_type text not null default 'Not'
    check (interaction_type in ('Arama', 'E-posta', 'Toplanti', 'Ziyaret', 'Not')),
  subject text not null,
  note text,
  interaction_at timestamptz not null default now(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_tasks (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.crm_accounts(id) on delete cascade,
  title text not null,
  status text not null default 'Acik'
    check (status in ('Acik', 'Devam ediyor', 'Tamamlandi', 'Iptal')),
  priority text not null default 'Orta'
    check (priority in ('Dusuk', 'Orta', 'Yuksek')),
  assigned_to text,
  due_date date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists crm_accounts_institution_idx on public.crm_accounts(institution_id);
create index if not exists crm_accounts_status_idx on public.crm_accounts(status);
create index if not exists crm_accounts_next_action_idx on public.crm_accounts(next_action_date);
create index if not exists crm_contacts_account_idx on public.crm_contacts(account_id);
create index if not exists crm_interactions_account_idx on public.crm_interactions(account_id);
create index if not exists crm_interactions_date_idx on public.crm_interactions(interaction_at desc);
create index if not exists crm_tasks_account_idx on public.crm_tasks(account_id);
create index if not exists crm_tasks_due_date_idx on public.crm_tasks(due_date);

drop trigger if exists crm_accounts_set_updated_at on public.crm_accounts;
create trigger crm_accounts_set_updated_at
before update on public.crm_accounts
for each row execute function public.set_updated_at();

drop trigger if exists crm_contacts_set_updated_at on public.crm_contacts;
create trigger crm_contacts_set_updated_at
before update on public.crm_contacts
for each row execute function public.set_updated_at();

drop trigger if exists crm_tasks_set_updated_at on public.crm_tasks;
create trigger crm_tasks_set_updated_at
before update on public.crm_tasks
for each row execute function public.set_updated_at();

alter table public.crm_accounts enable row level security;
alter table public.crm_contacts enable row level security;
alter table public.crm_interactions enable row level security;
alter table public.crm_tasks enable row level security;

drop policy if exists "Internal users manage CRM accounts" on public.crm_accounts;
create policy "Internal users manage CRM accounts"
on public.crm_accounts for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "Institutions read own CRM account" on public.crm_accounts;
create policy "Institutions read own CRM account"
on public.crm_accounts for select
to authenticated
using (
  public.current_app_role() = 'institution'
  and institution_id = public.current_institution_id()
);

drop policy if exists "Internal users manage CRM contacts" on public.crm_contacts;
create policy "Internal users manage CRM contacts"
on public.crm_contacts for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "Institutions read own CRM contacts" on public.crm_contacts;
create policy "Institutions read own CRM contacts"
on public.crm_contacts for select
to authenticated
using (
  public.current_app_role() = 'institution'
  and exists (
    select 1
    from public.crm_accounts account
    where account.id = crm_contacts.account_id
      and account.institution_id = public.current_institution_id()
  )
);

drop policy if exists "Internal users manage CRM interactions" on public.crm_interactions;
create policy "Internal users manage CRM interactions"
on public.crm_interactions for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "Institutions read own CRM interactions" on public.crm_interactions;
create policy "Institutions read own CRM interactions"
on public.crm_interactions for select
to authenticated
using (
  public.current_app_role() = 'institution'
  and exists (
    select 1
    from public.crm_accounts account
    where account.id = crm_interactions.account_id
      and account.institution_id = public.current_institution_id()
  )
);

drop policy if exists "Internal users manage CRM tasks" on public.crm_tasks;
create policy "Internal users manage CRM tasks"
on public.crm_tasks for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "Institutions read own CRM tasks" on public.crm_tasks;
create policy "Institutions read own CRM tasks"
on public.crm_tasks for select
to authenticated
using (
  public.current_app_role() = 'institution'
  and exists (
    select 1
    from public.crm_accounts account
    where account.id = crm_tasks.account_id
      and account.institution_id = public.current_institution_id()
  )
);
