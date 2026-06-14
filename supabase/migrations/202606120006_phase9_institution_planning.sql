create table if not exists public.trial_calendar_entries (
  id uuid primary key default gen_random_uuid(),
  institution_id text not null references public.institutions(id) on delete cascade,
  title text not null,
  grade text,
  exam_date date not null,
  preparation_deadline date not null,
  quantity integer not null default 0 check (quantity >= 0),
  status text not null default 'Planlandi'
    check (status in ('Taslak', 'Planlandi', 'Operasyon acildi', 'Iptal')),
  auto_create_operation boolean not null default true,
  operation_id text references public.operations(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.book_orders (
  id uuid primary key default gen_random_uuid(),
  institution_id text not null references public.institutions(id) on delete cascade,
  order_no text not null unique,
  title text not null,
  publisher text,
  quantity integer not null default 0 check (quantity >= 0),
  requested_date date not null default current_date,
  deadline date,
  status text not null default 'Talep alindi'
    check (status in ('Talep alindi', 'Onaylandi', 'Hazirlaniyor', 'Kargoda', 'Teslim edildi', 'Iptal')),
  owner text,
  operation_id text references public.operations(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trial_calendar_institution_date_idx
on public.trial_calendar_entries(institution_id, exam_date);

create index if not exists book_orders_institution_status_idx
on public.book_orders(institution_id, status);

drop trigger if exists trial_calendar_set_updated_at on public.trial_calendar_entries;
create trigger trial_calendar_set_updated_at
before update on public.trial_calendar_entries
for each row execute function public.set_updated_at();

drop trigger if exists book_orders_set_updated_at on public.book_orders;
create trigger book_orders_set_updated_at
before update on public.book_orders
for each row execute function public.set_updated_at();

alter table public.trial_calendar_entries enable row level security;
alter table public.book_orders enable row level security;

drop policy if exists "trial_calendar_read" on public.trial_calendar_entries;
create policy "trial_calendar_read"
on public.trial_calendar_entries for select
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  or institution_id = public.current_institution_id()
);

drop policy if exists "trial_calendar_manage" on public.trial_calendar_entries;
create policy "trial_calendar_manage"
on public.trial_calendar_entries for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff'));

drop policy if exists "book_orders_read" on public.book_orders;
create policy "book_orders_read"
on public.book_orders for select
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  or institution_id = public.current_institution_id()
);

drop policy if exists "book_orders_internal_manage" on public.book_orders;
create policy "book_orders_internal_manage"
on public.book_orders for all
to authenticated
using (public.current_app_role() in ('admin', 'order_staff'))
with check (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "book_orders_institution_create" on public.book_orders;
create policy "book_orders_institution_create"
on public.book_orders for insert
to authenticated
with check (
  public.current_app_role() = 'institution'
  and institution_id = public.current_institution_id()
  and status = 'Talep alindi'
  and operation_id is null
);
