create table if not exists public.finance_records (
  id uuid primary key default gen_random_uuid(),
  operation_id text not null unique references public.operations(id) on delete cascade,
  institution_id text not null references public.institutions(id) on delete cascade,
  unit_price numeric(12,2) not null default 0,
  cost_price numeric(12,2) not null default 0,
  quantity integer not null default 0 check (quantity >= 0),
  invoice_no text,
  payment_status text not null default 'Bekliyor'
    check (payment_status in ('Bekliyor', 'Kismi tahsilat', 'Tahsil edildi', 'Iptal')),
  paid_amount numeric(12,2) not null default 0 check (paid_amount >= 0),
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stock_items (
  id text primary key,
  name text not null,
  template text not null unique,
  on_hand integer not null default 0 check (on_hand >= 0),
  minimum_level integer not null default 0 check (minimum_level >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  stock_item_id text not null references public.stock_items(id) on delete cascade,
  operation_id text references public.operations(id) on delete set null,
  movement_type text not null check (movement_type in ('Giris', 'Cikis', 'Rezerv', 'Rezerv iptal', 'Duzeltme')),
  quantity integer not null check (quantity > 0),
  description text,
  actor_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.quality_checks (
  id uuid primary key default gen_random_uuid(),
  operation_id text not null references public.operations(id) on delete cascade,
  check_key text not null,
  label text not null,
  completed boolean not null default false,
  completed_by text,
  completed_at timestamptz,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(operation_id, check_key)
);

create table if not exists public.notification_records (
  id text primary key,
  operation_id text references public.operations(id) on delete cascade,
  recipient text not null,
  audience text not null,
  channel text not null,
  title text not null,
  description text,
  priority text not null default 'medium'
    check (priority in ('high', 'medium', 'low')),
  status text not null default 'Bekliyor'
    check (status in ('Bekliyor', 'Gonderildi', 'Okundu', 'Iptal')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sync_runs (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('local_to_cloud', 'cloud_to_local', 'status_check')),
  status text not null check (status in ('Basarili', 'Hatali')),
  record_count integer not null default 0,
  message text,
  actor_name text,
  created_at timestamptz not null default now()
);

insert into public.stock_items (id, name, template, on_hand, minimum_level)
values
  ('stock-trial-booklet', 'Deneme kitapcigi', 'Deneme sinavi paketi', 1280, 300),
  ('stock-report-credit', 'Rapor kontoru', 'Sonuc raporu toplama', 860, 200),
  ('stock-registration-file', 'Kayit dosyasi', 'Kayit dosyasi hazirlama', 420, 100),
  ('stock-book-set', 'Kaynak kitap seti', 'Toplu kitap teslimati', 310, 100)
on conflict (id) do update
set name = excluded.name,
    template = excluded.template,
    minimum_level = excluded.minimum_level,
    updated_at = now();

create index if not exists finance_records_institution_status_idx
on public.finance_records(institution_id, payment_status);

create index if not exists stock_movements_item_date_idx
on public.stock_movements(stock_item_id, created_at desc);

create index if not exists quality_checks_operation_idx
on public.quality_checks(operation_id);

create index if not exists notification_records_status_idx
on public.notification_records(status, priority);

drop trigger if exists finance_records_set_updated_at on public.finance_records;
create trigger finance_records_set_updated_at before update on public.finance_records
for each row execute function public.set_updated_at();

drop trigger if exists stock_items_set_updated_at on public.stock_items;
create trigger stock_items_set_updated_at before update on public.stock_items
for each row execute function public.set_updated_at();

drop trigger if exists quality_checks_set_updated_at on public.quality_checks;
create trigger quality_checks_set_updated_at before update on public.quality_checks
for each row execute function public.set_updated_at();

drop trigger if exists notification_records_set_updated_at on public.notification_records;
create trigger notification_records_set_updated_at before update on public.notification_records
for each row execute function public.set_updated_at();

alter table public.finance_records enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.quality_checks enable row level security;
alter table public.notification_records enable row level security;
alter table public.sync_runs enable row level security;

drop policy if exists "finance_internal_manage" on public.finance_records;
create policy "finance_internal_manage" on public.finance_records for all to authenticated
using (public.current_app_role() in ('admin', 'order_staff'))
with check (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "finance_institution_read" on public.finance_records;
create policy "finance_institution_read" on public.finance_records for select to authenticated
using (institution_id = public.current_institution_id());

drop policy if exists "stock_internal_read" on public.stock_items;
create policy "stock_internal_read" on public.stock_items for select to authenticated
using (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "stock_admin_manage" on public.stock_items;
create policy "stock_admin_manage" on public.stock_items for all to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

drop policy if exists "stock_movements_internal_read" on public.stock_movements;
create policy "stock_movements_internal_read" on public.stock_movements for select to authenticated
using (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "stock_movements_internal_insert" on public.stock_movements;
create policy "stock_movements_internal_insert" on public.stock_movements for insert to authenticated
with check (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "quality_internal_manage" on public.quality_checks;
create policy "quality_internal_manage" on public.quality_checks for all to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "notifications_internal_manage" on public.notification_records;
create policy "notifications_internal_manage" on public.notification_records for all to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "notifications_institution_read" on public.notification_records;
create policy "notifications_institution_read" on public.notification_records for select to authenticated
using (
  audience = 'Kurum'
  and exists (
    select 1 from public.operations operation
    where operation.id = operation_id
      and operation.institution_id = public.current_institution_id()
  )
);

drop policy if exists "sync_runs_admin_manage" on public.sync_runs;
create policy "sync_runs_admin_manage" on public.sync_runs for all to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');
