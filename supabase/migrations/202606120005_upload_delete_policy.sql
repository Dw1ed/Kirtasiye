drop policy if exists "uploads_internal_delete" on public.operation_uploads;
create policy "uploads_internal_delete"
on public.operation_uploads for delete
to authenticated
using (
  public.current_app_role() in ('admin', 'trial_staff', 'order_staff')
  and exists (
    select 1
    from public.operations operation
    where operation.id = operation_uploads.operation_id
  )
);
