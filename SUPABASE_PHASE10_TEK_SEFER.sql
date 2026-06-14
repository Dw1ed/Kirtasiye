begin;

create table if not exists public.shipping_providers (
  id text primary key,
  name text not null,
  adapter_key text not null unique,
  tracking_url_template text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  book_order_id uuid not null references public.book_orders(id) on delete cascade,
  institution_id text not null references public.institutions(id) on delete cascade,
  provider_id text not null references public.shipping_providers(id),
  tracking_number text not null,
  status text not null default 'Kayit olusturuldu'
    check (
      status in (
        'Kayit olusturuldu',
        'Kargoya verildi',
        'Transfer merkezinde',
        'Dagitimda',
        'Teslim edildi',
        'Teslim edilemedi',
        'Iade surecinde',
        'Iade edildi',
        'Iptal'
      )
    ),
  recipient_name text,
  recipient_city text,
  shipped_at timestamptz,
  estimated_delivery_at timestamptz,
  delivered_at timestamptz,
  last_event_at timestamptz,
  last_event_description text,
  last_synced_at timestamptz,
  sync_status text not null default 'Bekliyor'
    check (sync_status in ('Bekliyor', 'Basarili', 'Hatali')),
  sync_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider_id, tracking_number)
);

create table if not exists public.shipment_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  external_event_id text,
  status text not null,
  description text not null,
  location text,
  event_at timestamptz not null,
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  unique(shipment_id, external_event_id)
);

create table if not exists public.shipment_sync_logs (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  provider_id text not null references public.shipping_providers(id),
  status text not null check (status in ('Basarili', 'Hatali')),
  response_code integer,
  error_message text,
  response_payload jsonb,
  synced_at timestamptz not null default now()
);

create index if not exists shipments_institution_status_idx
  on public.shipments(institution_id, status);

create index if not exists shipments_book_order_idx
  on public.shipments(book_order_id);

create index if not exists shipment_events_shipment_date_idx
  on public.shipment_events(shipment_id, event_at desc);

insert into public.shipping_providers (id, name, adapter_key, tracking_url_template)
values
  ('manual', 'Manuel takip', 'manual', null),
  ('yurtici', 'Yurtici Kargo', 'yurtici', null),
  ('aras', 'Aras Kargo', 'aras', null),
  ('mng', 'MNG Kargo', 'mng', null),
  ('surat', 'Surat Kargo', 'surat', null)
on conflict (id) do update
set name = excluded.name,
    adapter_key = excluded.adapter_key,
    updated_at = now();

drop trigger if exists shipping_providers_set_updated_at on public.shipping_providers;
create trigger shipping_providers_set_updated_at
before update on public.shipping_providers
for each row execute function public.set_updated_at();

drop trigger if exists shipments_set_updated_at on public.shipments;
create trigger shipments_set_updated_at
before update on public.shipments
for each row execute function public.set_updated_at();

alter table public.shipping_providers enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;
alter table public.shipment_sync_logs enable row level security;

drop policy if exists "shipping_providers_read" on public.shipping_providers;
create policy "shipping_providers_read"
on public.shipping_providers for select
to authenticated
using (true);

drop policy if exists "shipping_providers_admin_manage" on public.shipping_providers;
create policy "shipping_providers_admin_manage"
on public.shipping_providers for all
to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

drop policy if exists "shipments_read" on public.shipments;
create policy "shipments_read"
on public.shipments for select
to authenticated
using (
  public.current_app_role() in ('admin', 'order_staff')
  or institution_id = public.current_institution_id()
);

drop policy if exists "shipments_internal_manage" on public.shipments;
create policy "shipments_internal_manage"
on public.shipments for all
to authenticated
using (public.current_app_role() in ('admin', 'order_staff'))
with check (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "shipment_events_read" on public.shipment_events;
create policy "shipment_events_read"
on public.shipment_events for select
to authenticated
using (
  exists (
    select 1
    from public.shipments shipment
    where shipment.id = shipment_id
      and (
        public.current_app_role() in ('admin', 'order_staff')
        or shipment.institution_id = public.current_institution_id()
      )
  )
);

drop policy if exists "shipment_events_internal_manage" on public.shipment_events;
create policy "shipment_events_internal_manage"
on public.shipment_events for all
to authenticated
using (public.current_app_role() in ('admin', 'order_staff'))
with check (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "shipment_sync_logs_internal_read" on public.shipment_sync_logs;
create policy "shipment_sync_logs_internal_read"
on public.shipment_sync_logs for select
to authenticated
using (public.current_app_role() in ('admin', 'order_staff'));

drop policy if exists "shipment_sync_logs_internal_manage" on public.shipment_sync_logs;
create policy "shipment_sync_logs_internal_manage"
on public.shipment_sync_logs for all
to authenticated
using (public.current_app_role() in ('admin', 'order_staff'))
with check (public.current_app_role() in ('admin', 'order_staff'));

commit;
