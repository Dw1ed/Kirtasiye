create table if not exists public.crm_opportunities (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.crm_accounts(id) on delete cascade,
  title text not null,
  stage text not null default 'Yeni'
    check (stage in ('Yeni', 'Gorusme', 'Teklif', 'Kazanildi', 'Kaybedildi')),
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  probability integer not null default 20 check (probability between 0 and 100),
  expected_close_date date,
  owner text,
  product_type text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists crm_opportunities_account_idx
on public.crm_opportunities(account_id);

create index if not exists crm_opportunities_stage_idx
on public.crm_opportunities(stage);

create index if not exists crm_opportunities_close_date_idx
on public.crm_opportunities(expected_close_date);

drop trigger if exists crm_opportunities_set_updated_at on public.crm_opportunities;
create trigger crm_opportunities_set_updated_at
before update on public.crm_opportunities
for each row execute function public.set_updated_at();

alter table public.crm_opportunities enable row level security;

drop policy if exists "Internal users manage CRM opportunities" on public.crm_opportunities;
create policy "Internal users manage CRM opportunities"
on public.crm_opportunities for all
to authenticated
using (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'))
with check (public.current_app_role() in ('admin', 'trial_staff', 'order_staff'));

drop policy if exists "Institutions read own CRM opportunities" on public.crm_opportunities;
create policy "Institutions read own CRM opportunities"
on public.crm_opportunities for select
to authenticated
using (
  public.current_app_role() = 'institution'
  and exists (
    select 1
    from public.crm_accounts account
    where account.id = crm_opportunities.account_id
      and account.institution_id = public.current_institution_id()
  )
);
