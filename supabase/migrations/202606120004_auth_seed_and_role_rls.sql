insert into public.institutions (id, name, city, contact, team, capacity)
values
  ('inst-1', 'Bilge Koleji', 'Kadikoy', 'Zeynep Yilmaz', 'Anadolu ekibi', 184),
  ('inst-2', 'Mavi Akademi', 'Uskudar', 'Cem Arman', 'Anadolu ekibi', 96),
  ('inst-3', 'Kuzey Kurs Merkezi', 'Besiktas', 'Elif Sonmez', 'Avrupa ekibi', 132),
  ('inst-4', 'Pusula Egitim', 'Bakirkoy', 'Baris Eren', 'Avrupa ekibi', 210)
on conflict (id) do update set
  name = excluded.name,
  city = excluded.city,
  contact = excluded.contact,
  team = excluded.team,
  capacity = excluded.capacity;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_name text;
  profile_role text := 'institution';
  profile_title text;
  profile_institution_id text;
begin
  case lower(new.email)
    when 'admin@operasyon.com.tr' then
      profile_name := 'Ayse Demir';
      profile_role := 'admin';
      profile_title := 'Operasyon Yoneticisi';
    when 'deneme@operasyon.com.tr' then
      profile_name := 'Mert Kaya';
      profile_role := 'trial_staff';
      profile_title := 'Deneme Takip Elemani';
    when 'siparis@operasyon.com.tr' then
      profile_name := 'Selin Arslan';
      profile_role := 'order_staff';
      profile_title := 'Siparis Takip Elemani';
    when 'bilge@kurum.com.tr' then
      profile_name := 'Zeynep Yilmaz';
      profile_role := 'institution';
      profile_title := 'Bilge Koleji Yetkilisi';
      profile_institution_id := 'inst-1';
    when 'mavi@kurum.com.tr' then
      profile_name := 'Cem Arman';
      profile_role := 'institution';
      profile_title := 'Mavi Akademi Yetkilisi';
      profile_institution_id := 'inst-2';
    else
      profile_name := case
        when nullif(new.raw_user_meta_data ->> 'name', '') is not null
          then new.raw_user_meta_data ->> 'name'
        else split_part(new.email, '@', 1)
      end;
      profile_title := nullif(new.raw_user_meta_data ->> 'title', '');
      profile_institution_id := nullif(new.raw_user_meta_data ->> 'institution_id', '');
  end case;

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
    false
  )
  on conflict (id) do update set
    name = excluded.name,
    role = excluded.role,
    title = excluded.title,
    institution_id = excluded.institution_id,
    can_manage_accounts = excluded.can_manage_accounts;

  return new;
end;
$$;

update public.profiles profile
set
  name = case lower(auth_user.email)
    when 'admin@operasyon.com.tr' then 'Ayse Demir'
    when 'deneme@operasyon.com.tr' then 'Mert Kaya'
    when 'siparis@operasyon.com.tr' then 'Selin Arslan'
    when 'bilge@kurum.com.tr' then 'Zeynep Yilmaz'
    when 'mavi@kurum.com.tr' then 'Cem Arman'
    else profile.name
  end,
  role = case lower(auth_user.email)
    when 'admin@operasyon.com.tr' then 'admin'
    when 'deneme@operasyon.com.tr' then 'trial_staff'
    when 'siparis@operasyon.com.tr' then 'order_staff'
    when 'bilge@kurum.com.tr' then 'institution'
    when 'mavi@kurum.com.tr' then 'institution'
    else profile.role
  end,
  institution_id = case lower(auth_user.email)
    when 'bilge@kurum.com.tr' then 'inst-1'
    when 'mavi@kurum.com.tr' then 'inst-2'
    else null
  end,
  can_manage_accounts = false
from auth.users auth_user
where profile.id = auth_user.id
  and lower(auth_user.email) in (
    'admin@operasyon.com.tr',
    'deneme@operasyon.com.tr',
    'siparis@operasyon.com.tr',
    'bilge@kurum.com.tr',
    'mavi@kurum.com.tr'
  );

drop policy if exists "operations_role_read" on public.operations;
create policy "operations_role_read"
on public.operations for select
to authenticated
using (
  public.current_app_role() = 'admin'
  or (
    public.current_app_role() = 'trial_staff'
    and template in ('Deneme sinavi paketi', 'Sonuc raporu toplama')
  )
  or (
    public.current_app_role() = 'order_staff'
    and template in ('Kayit dosyasi hazirlama', 'Toplu kitap teslimati')
  )
  or institution_id = public.current_institution_id()
);

drop policy if exists "operations_internal_write" on public.operations;
create policy "operations_internal_write"
on public.operations for all
to authenticated
using (
  public.current_app_role() = 'admin'
  or (
    public.current_app_role() = 'trial_staff'
    and template in ('Deneme sinavi paketi', 'Sonuc raporu toplama')
  )
  or (
    public.current_app_role() = 'order_staff'
    and template in ('Kayit dosyasi hazirlama', 'Toplu kitap teslimati')
  )
)
with check (
  public.current_app_role() = 'admin'
  or (
    public.current_app_role() = 'trial_staff'
    and template in ('Deneme sinavi paketi', 'Sonuc raporu toplama')
  )
  or (
    public.current_app_role() = 'order_staff'
    and template in ('Kayit dosyasi hazirlama', 'Toplu kitap teslimati')
  )
);

drop policy if exists "results_role_read" on public.operation_results;
create policy "results_role_read"
on public.operation_results for select
to authenticated
using (
  institution_id = public.current_institution_id()
  or exists (
    select 1
    from public.operations operation
    where operation.id = operation_results.operation_id
  )
);

drop policy if exists "results_internal_write" on public.operation_results;
create policy "results_internal_write"
on public.operation_results for all
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  and
  exists (
    select 1
    from public.operations operation
    where operation.id = operation_results.operation_id
  )
)
with check (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  and
  exists (
    select 1
    from public.operations operation
    where operation.id = operation_results.operation_id
  )
);

drop policy if exists "uploads_role_read" on public.operation_uploads;
create policy "uploads_role_read"
on public.operation_uploads for select
to authenticated
using (
  institution_id = public.current_institution_id()
  or exists (
    select 1
    from public.operations operation
    where operation.id = operation_uploads.operation_id
  )
);

drop policy if exists "uploads_institution_insert" on public.operation_uploads;
create policy "uploads_institution_insert"
on public.operation_uploads for insert
to authenticated
with check (
  (
    public.current_app_role() = 'institution'
    and institution_id = public.current_institution_id()
    and exists (
      select 1
      from public.operations operation
      where operation.id = operation_uploads.operation_id
        and operation.institution_id = public.current_institution_id()
    )
  )
  or (
    public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
    and exists (
      select 1
      from public.operations operation
      where operation.id = operation_uploads.operation_id
    )
  )
);

drop policy if exists "uploads_internal_update" on public.operation_uploads;
create policy "uploads_internal_update"
on public.operation_uploads for update
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  and
  exists (
    select 1
    from public.operations operation
    where operation.id = operation_uploads.operation_id
  )
)
with check (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  and
  exists (
    select 1
    from public.operations operation
    where operation.id = operation_uploads.operation_id
  )
);
