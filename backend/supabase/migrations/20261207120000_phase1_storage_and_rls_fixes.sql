-- =============================================================================
-- PHASE 1 — Storage buckets & RLS gap fixes
--
-- Scope:
--   1. Create the storage buckets used by the frontend (`deliverables`,
--      `invoices`) with explicit write policies.
--   2. Allow the admin dashboard to manage formations / quiz questions and
--      upload pedagogical resources to the private `formations` bucket.
--   3. Close RLS gaps that silently blocked existing features:
--      notifications (read/update/delete/broadcast), tasks checklist,
--      invoices, admin updates on projects & appointments.
--
-- All statements are idempotent so the migration can be replayed safely.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Storage buckets
-- The current UI reads deliverables/invoices through public URLs, so these two
-- buckets are public. The `formations` bucket stays private (signed URLs).
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('deliverables', 'deliverables', true, 52428800, null),
  ('invoices', 'invoices', true, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 2. Storage policies — deliverables
-- Object path convention: {project_id}/{timestamp}_{file_name}
-- -----------------------------------------------------------------------------
drop policy if exists storage_incube_upload_deliverable on storage.objects;
create policy storage_incube_upload_deliverable
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'deliverables'
    and public.is_active_incube()
    and exists (
      select 1
      from public.projects p
      where p.id::text = (storage.foldername(name))[1]
        and p.incube_id = auth.uid()
    )
  );

drop policy if exists storage_read_deliverable on storage.objects;
create policy storage_read_deliverable
  on storage.objects for select to authenticated
  using (
    bucket_id = 'deliverables'
    and (
      public.is_active_admin()
      or exists (
        select 1
        from public.projects p
        where p.id::text = (storage.foldername(name))[1]
          and (p.incube_id = auth.uid() or p.mentor_id = auth.uid())
      )
    )
  );

drop policy if exists storage_admin_delete_deliverable on storage.objects;
create policy storage_admin_delete_deliverable
  on storage.objects for delete to authenticated
  using (bucket_id = 'deliverables' and public.is_active_admin());

-- -----------------------------------------------------------------------------
-- 3. Storage policies — invoices
-- Object path convention: {entreprise_id}/{timestamp}_{file_name}
-- -----------------------------------------------------------------------------
drop policy if exists storage_admin_upload_invoice on storage.objects;
create policy storage_admin_upload_invoice
  on storage.objects for insert to authenticated
  with check (bucket_id = 'invoices' and public.is_active_admin());

drop policy if exists storage_read_invoice on storage.objects;
create policy storage_read_invoice
  on storage.objects for select to authenticated
  using (
    bucket_id = 'invoices'
    and (
      public.is_active_admin()
      or exists (
        select 1
        from public.profiles p
        where p.id::text = (storage.foldername(name))[1]
          and p.id = auth.uid()
          and p.role = 'entreprise'
          and p.status = 'active'
      )
    )
  );

drop policy if exists storage_admin_delete_invoice on storage.objects;
create policy storage_admin_delete_invoice
  on storage.objects for delete to authenticated
  using (bucket_id = 'invoices' and public.is_active_admin());

-- -----------------------------------------------------------------------------
-- 4. Storage policies — formations (private bucket)
-- Mentors upload into their own {mentor_id}/ folder (existing policies).
-- Admins publish from the dashboard and must be allowed to read/delete too.
-- -----------------------------------------------------------------------------
drop policy if exists storage_admin_upload_formation on storage.objects;
create policy storage_admin_upload_formation
  on storage.objects for insert to authenticated
  with check (bucket_id = 'formations' and public.is_active_admin());

drop policy if exists storage_admin_delete_formation on storage.objects;
create policy storage_admin_delete_formation
  on storage.objects for delete to authenticated
  using (bucket_id = 'formations' and public.is_active_admin());

-- -----------------------------------------------------------------------------
-- 5. Formations & quiz questions managed by the admin dashboard
-- -----------------------------------------------------------------------------
drop policy if exists admin_manage_formations on public.formations;
create policy admin_manage_formations
  on public.formations for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

alter table public.quiz_questions enable row level security;
grant select, insert, update, delete on public.quiz_questions to authenticated;

drop policy if exists authenticated_read_quiz_questions on public.quiz_questions;
create policy authenticated_read_quiz_questions
  on public.quiz_questions for select to authenticated
  using (true);

drop policy if exists mentor_manage_quiz_questions on public.quiz_questions;
create policy mentor_manage_quiz_questions
  on public.quiz_questions for all to authenticated
  using (
    public.is_active_admin()
    or (
      public.is_active_mentor()
      and exists (
        select 1
        from public.formations f
        where f.id = quiz_questions.formation_id
          and f.created_by = auth.uid()
      )
    )
  )
  with check (
    public.is_active_admin()
    or (
      public.is_active_mentor()
      and exists (
        select 1
        from public.formations f
        where f.id = quiz_questions.formation_id
          and f.created_by = auth.uid()
      )
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Notifications — mark as read / delete / admin broadcast
-- Inserts from regular users stay forbidden (triggers and SECURITY DEFINER
-- functions handle system notifications).
-- -----------------------------------------------------------------------------
grant insert, update, delete on public.notifications to authenticated;

drop policy if exists user_update_own_notifications on public.notifications;
create policy user_update_own_notifications
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists user_delete_own_notifications on public.notifications;
create policy user_delete_own_notifications
  on public.notifications for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists admin_insert_notifications on public.notifications;
create policy admin_insert_notifications
  on public.notifications for insert to authenticated
  with check (public.is_active_admin());

-- -----------------------------------------------------------------------------
-- 7. Tasks checklist (incube dashboard + mentor follow-up)
-- -----------------------------------------------------------------------------
alter table public.tasks enable row level security;
grant select, insert, update, delete on public.tasks to authenticated;

drop policy if exists incube_read_own_tasks on public.tasks;
create policy incube_read_own_tasks
  on public.tasks for select to authenticated
  using (incube_id = auth.uid() and public.is_active_incube());

drop policy if exists incube_insert_own_tasks on public.tasks;
create policy incube_insert_own_tasks
  on public.tasks for insert to authenticated
  with check (incube_id = auth.uid() and public.is_active_incube());

drop policy if exists incube_update_own_tasks on public.tasks;
create policy incube_update_own_tasks
  on public.tasks for update to authenticated
  using (incube_id = auth.uid() and public.is_active_incube())
  with check (incube_id = auth.uid() and public.is_active_incube());

drop policy if exists incube_delete_own_tasks on public.tasks;
create policy incube_delete_own_tasks
  on public.tasks for delete to authenticated
  using (incube_id = auth.uid() and public.is_active_incube());

drop policy if exists mentor_read_assigned_tasks on public.tasks;
create policy mentor_read_assigned_tasks
  on public.tasks for select to authenticated
  using (
    public.is_active_mentor()
    and exists (
      select 1
      from public.projects p
      where p.incube_id = tasks.incube_id
        and p.mentor_id = auth.uid()
    )
  );

drop policy if exists admin_read_all_tasks on public.tasks;
create policy admin_read_all_tasks
  on public.tasks for select to authenticated
  using (public.is_active_admin());

-- -----------------------------------------------------------------------------
-- 7b. Progressions — the incube UI upserts on (user_id, formation_id), which
-- requires a real unique constraint. Deduplicate legacy rows first.
-- -----------------------------------------------------------------------------
delete from public.progressions p
using public.progressions q
where p.user_id = q.user_id
  and p.formation_id = q.formation_id
  and p.ctid < q.ctid;

create unique index if not exists progressions_user_formation_unique
  on public.progressions (user_id, formation_id);

-- -----------------------------------------------------------------------------
-- 8. Invoices (admin billing + entreprise read-only access)
-- -----------------------------------------------------------------------------
alter table public.invoices enable row level security;
grant select, insert, update, delete on public.invoices to authenticated;

drop policy if exists admin_manage_invoices on public.invoices;
create policy admin_manage_invoices
  on public.invoices for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists enterprise_read_own_invoices on public.invoices;
create policy enterprise_read_own_invoices
  on public.invoices for select to authenticated
  using (entreprise_id = auth.uid() and public.is_active_enterprise());

-- -----------------------------------------------------------------------------
-- 9. Admin arbitration — projects matching & appointments supervision
-- -----------------------------------------------------------------------------
grant update on public.profiles to authenticated;

drop policy if exists admin_update_profiles on public.profiles;
create policy admin_update_profiles
  on public.profiles for update to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

grant update on public.projects to authenticated;

drop policy if exists admin_update_projects on public.projects;
create policy admin_update_projects
  on public.projects for update to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

grant update on public.appointments to authenticated;

drop policy if exists admin_update_appointments on public.appointments;
create policy admin_update_appointments
  on public.appointments for update to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

commit;
