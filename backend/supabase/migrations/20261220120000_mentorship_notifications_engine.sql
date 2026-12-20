-- =============================================================================
-- MENTORSHIP SCHEDULING & EVENT-DRIVEN NOTIFICATION ENGINE
--
-- Consolidates the appointment lifecycle (recurring availability, strict
-- booking guardrails, mentor decisions, admin arbitration) and drives every
-- `public.notifications` row from database triggers so no UI path can forget
-- to notify a user.
--
-- Highlights:
--   * reconcile `meet_link` / `meeting_url` columns (single source of truth)
--   * guarantee `appointments.status = 'cancelled'` is accepted by the CHECK
--   * `book_mentor_slot` accepts mandatory agenda notes + anti-double-booking
--   * `propose_mentor_appointment` enforces the same guardrails
--   * `get_mentor_booked_slots` exposes booked slots of a mentor to his/her
--     assigned incubés without leaking other incubés' appointment details
--   * `update_mentor_appointment` persists `meet_link` properly
--   * triggers generate `kind = 'appointment' | 'deliverable'` notifications
--   * `mark_all_notifications_read()` sets `read_at = now()` server-side
--   * `supabase_realtime` publishes appointments, mentor_availability,
--     notifications
--
-- Idempotent: safe to replay after 20261212130000_onboarding_registration.sql.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Appointment columns & meet link reconciliation
-- -----------------------------------------------------------------------------
alter table public.appointments
  add column if not exists agenda_notes text,
  add column if not exists mentor_notes text,
  add column if not exists meet_link text,
  add column if not exists meeting_url text;

update public.appointments
set meet_link = coalesce(meet_link, meeting_url),
    meeting_url = coalesce(meeting_url, meet_link)
where (meet_link is null and meeting_url is not null)
   or (meeting_url is null and meet_link is not null);

create or replace function public.sync_appointment_meet_link()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' then
    if new.meet_link is distinct from old.meet_link
       and new.meeting_url is not distinct from old.meeting_url then
      new.meeting_url := new.meet_link;
    elsif new.meeting_url is distinct from old.meeting_url
       and new.meet_link is not distinct from old.meet_link then
      new.meet_link := new.meeting_url;
    elsif new.meet_link is null then
      new.meet_link := new.meeting_url;
    elsif new.meeting_url is null then
      new.meeting_url := new.meet_link;
    else
      new.meeting_url := new.meet_link;
    end if;
  else
    if new.meet_link is null then
      new.meet_link := new.meeting_url;
    else
      new.meeting_url := new.meet_link;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.sync_appointment_meet_link() from public, anon, authenticated;

drop trigger if exists appointments_sync_meet_link on public.appointments;
create trigger appointments_sync_meet_link
  before insert or update on public.appointments
  for each row execute function public.sync_appointment_meet_link();

-- -----------------------------------------------------------------------------
-- 2. Status constraint: guarantee 'cancelled' (and the other checked values)
-- -----------------------------------------------------------------------------
update public.appointments
set status = case lower(btrim(coalesce(status, '')))
  when 'en_attente' then 'pending'
  when 'accepte' then 'accepted'
  when 'accepté' then 'accepted'
  when 'confirme' then 'accepted'
  when 'confirmé' then 'accepted'
  when 'canceled' then 'cancelled'
  when 'annule' then 'cancelled'
  when 'annulé' then 'cancelled'
  when 'annulee' then 'cancelled'
  when 'annulée' then 'cancelled'
  when 'refuse' then 'rejected'
  when 'refusé' then 'rejected'
  when 'refusee' then 'rejected'
  when 'refusée' then 'rejected'
  when 'termine' then 'completed'
  when 'terminé' then 'completed'
  else 'pending'
end
where status is null
   or status not in ('pending', 'accepted', 'rejected', 'cancelled', 'completed');

alter table public.appointments alter column status set default 'pending';

alter table public.appointments
  drop constraint if exists appointments_status_check;

alter table public.appointments
  add constraint appointments_status_check
  check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'completed'));

-- -----------------------------------------------------------------------------
-- 3. Booking RPCs — strict guardrails
-- -----------------------------------------------------------------------------
drop function if exists public.book_mentor_slot(uuid, timestamptz);
drop function if exists public.update_mentor_appointment(uuid, text);
drop function if exists public.update_mentor_appointment(uuid, text, text);

create or replace function public.book_mentor_slot(
  p_mentor_id uuid,
  p_date_time timestamptz,
  p_agenda_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  appointment_id uuid;
  cleaned_notes text := btrim(coalesce(p_agenda_notes, ''));
  slot_hour text;
begin
  if not public.is_active_incube() then
    raise exception 'Incubé actif requis.' using errcode = '42501';
  end if;
  if p_date_time is null or p_date_time <= now() then
    raise exception 'Ce créneau est déjà passé.' using errcode = '22023';
  end if;
  if cleaned_notes = '' or char_length(cleaned_notes) > 500 then
    raise exception 'L’ordre du jour est obligatoire (1 à 500 caractères).' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.projects p
    join public.profiles mentor
      on mentor.id = p.mentor_id and mentor.role = 'mentor' and mentor.status = 'active'
    where p.incube_id = auth.uid()
      and p.mentor_id = p_mentor_id
  ) then
    raise exception 'Mentor non assigné à cet incubé.' using errcode = '42501';
  end if;

  slot_hour := date_trunc('hour', p_date_time at time zone 'UTC')::text;
  perform pg_advisory_xact_lock(hashtextextended(p_mentor_id::text || slot_hour, 0));

  -- Strict anti-double-booking rule: one active upcoming session per incubé.
  if exists (
    select 1
    from public.appointments a
    where a.incube_id = auth.uid()
      and a.status in ('pending', 'accepted')
      and a.date_time >= now()
  ) then
    raise exception 'Vous avez déjà une session à venir en attente ou confirmée. Annulez-la avant de réserver un nouveau créneau.'
      using errcode = '23505';
  end if;

  -- The requested hourly slot must sit inside an active availability window.
  if not exists (
    select 1
    from public.mentor_availability a
    where a.mentor_id = p_mentor_id
      and a.is_active
      and extract(dow from (p_date_time at time zone a.time_zone))::integer = a.day_of_week
      and (p_date_time at time zone a.time_zone)::date
        between (now() at time zone a.time_zone)::date
            and (now() at time zone a.time_zone)::date + 30
      and (p_date_time at time zone a.time_zone)::time >= a.start_time
      and (p_date_time at time zone a.time_zone)::time < a.end_time
      and extract(minute from (p_date_time at time zone a.time_zone))::integer = 0
  ) then
    raise exception 'Ce créneau ne fait plus partie des disponibilités du mentor.' using errcode = '22023';
  end if;

  -- Collision guard: any other incubé already requested/booked this hour.
  if exists (
    select 1
    from public.appointments a
    where a.mentor_id = p_mentor_id
      and a.status in ('pending', 'accepted')
      and abs(extract(epoch from (a.date_time - p_date_time))) < 3600
  ) then
    raise exception 'Ce créneau vient d’être réservé. Choisis-en un autre.' using errcode = '23505';
  end if;

  insert into public.appointments (incube_id, mentor_id, date_time, status, agenda_notes)
  values (auth.uid(), p_mentor_id, p_date_time, 'pending', cleaned_notes)
  returning id into appointment_id;

  return appointment_id;
end;
$$;

create or replace function public.propose_mentor_appointment(
  p_mentor_id uuid,
  p_date_time timestamptz,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  appointment_id uuid;
  cleaned_message text := btrim(coalesce(p_message, ''));
  slot_hour text;
begin
  if not public.is_active_incube() then
    raise exception 'Incubé actif requis.' using errcode = '42501';
  end if;
  if p_date_time is null or p_date_time <= now() then
    raise exception 'La date proposée doit être dans le futur.' using errcode = '22023';
  end if;
  if cleaned_message = '' or char_length(cleaned_message) > 500 then
    raise exception 'L’ordre du jour est obligatoire (1 à 500 caractères).' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.projects p
    join public.profiles mentor
      on mentor.id = p.mentor_id and mentor.role = 'mentor' and mentor.status = 'active'
    where p.incube_id = auth.uid()
      and p.mentor_id = p_mentor_id
  ) then
    raise exception 'Mentor non assigné à cet incubé.' using errcode = '42501';
  end if;

  slot_hour := date_trunc('hour', p_date_time at time zone 'UTC')::text;
  perform pg_advisory_xact_lock(hashtextextended(p_mentor_id::text || slot_hour, 0));

  -- Strict anti-double-booking rule: one active upcoming session per incubé.
  if exists (
    select 1
    from public.appointments a
    where a.incube_id = auth.uid()
      and a.status in ('pending', 'accepted')
      and a.date_time >= now()
  ) then
    raise exception 'Vous avez déjà une session à venir en attente ou confirmée. Annulez-la avant de réserver un nouveau créneau.'
      using errcode = '23505';
  end if;

  if exists (
    select 1
    from public.appointments a
    where a.mentor_id = p_mentor_id
      and a.status in ('pending', 'accepted')
      and abs(extract(epoch from (a.date_time - p_date_time))) < 3600
  ) then
    raise exception 'Ce créneau est déjà demandé ou réservé.' using errcode = '23505';
  end if;

  insert into public.appointments (incube_id, mentor_id, date_time, status, incube_message, agenda_notes)
  values (auth.uid(), p_mentor_id, p_date_time, 'pending', cleaned_message, cleaned_message)
  returning id into appointment_id;

  return appointment_id;
end;
$$;

create or replace function public.update_mentor_appointment(
  p_appointment_id uuid,
  p_status text,
  p_meeting_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_appointment public.appointments%rowtype;
  requested_date_time timestamptz;
  cleaned_link text := nullif(btrim(coalesce(p_meeting_url, '')), '');
begin
  if p_status is null or p_status not in ('accepted', 'rejected') then
    raise exception 'Statut de rendez-vous invalide.' using errcode = '22023';
  end if;
  if cleaned_link is not null
     and (char_length(cleaned_link) > 500 or cleaned_link !~* '^https?://') then
    raise exception 'Lien de visioconférence invalide.' using errcode = '22023';
  end if;
  if not public.is_active_mentor() then
    raise exception 'Mentor actif requis.' using errcode = '42501';
  end if;

  select a.date_time into requested_date_time
  from public.appointments a
  where a.id = p_appointment_id
    and a.mentor_id = auth.uid()
    and a.status = 'pending'
  for update;
  if not found then
    raise exception 'Demande de rendez-vous en attente introuvable.' using errcode = 'P0002';
  end if;
  if requested_date_time <= clock_timestamp() then
    raise exception 'La date proposée est déjà passée.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(auth.uid()::text || date_trunc('hour', requested_date_time at time zone 'UTC')::text, 0)
  );

  if p_status = 'accepted' and exists (
    select 1
    from public.appointments reserved
    where reserved.mentor_id = auth.uid()
      and reserved.status = 'accepted'
      and reserved.id <> p_appointment_id
      and abs(extract(epoch from (reserved.date_time - requested_date_time))) < 3600
  ) then
    raise exception 'Ce créneau a déjà été réservé.' using errcode = '23505';
  end if;

  update public.appointments a
  set status = p_status,
      meet_link = coalesce(cleaned_link, a.meet_link),
      meeting_url = coalesce(cleaned_link, a.meeting_url)
  where a.id = p_appointment_id
    and a.mentor_id = auth.uid()
    and a.status = 'pending'
    and a.date_time > clock_timestamp()
  returning a.* into updated_appointment;

  if not found then
    raise exception 'La demande est expirée ou a déjà été traitée.' using errcode = 'P0002';
  end if;

  return to_jsonb(updated_appointment) - 'meeting_url';
end;
$$;

create or replace function public.cancel_appointment(p_appointment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_appointment public.appointments%rowtype;
begin
  if not public.is_active_incube() and not public.is_active_mentor() then
    raise exception 'Un compte actif est requis.' using errcode = '42501';
  end if;

  update public.appointments a
  set status = 'cancelled'
  where a.id = p_appointment_id
    and a.date_time > now()
    and a.status in ('pending', 'accepted')
    and (
      (public.is_active_mentor() and a.mentor_id = auth.uid())
      or (public.is_active_incube() and a.incube_id = auth.uid())
    )
  returning a.* into updated_appointment;

  if not found then
    raise exception 'Rendez-vous à venir introuvable ou déjà annulé.' using errcode = 'P0002';
  end if;

  return to_jsonb(updated_appointment) - 'meeting_url';
end;
$$;

-- Booked slots of a mentor, exposed to the incubé assigned to that mentor.
-- Only timestamps are returned (no agenda notes, no other incubé identity).
create or replace function public.get_mentor_booked_slots(p_mentor_id uuid)
returns table (date_time timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_active_incube() then
    raise exception 'Incubé actif requis.' using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.projects p
    join public.profiles mentor
      on mentor.id = p.mentor_id and mentor.role = 'mentor' and mentor.status = 'active'
    where p.incube_id = auth.uid()
      and p.mentor_id = p_mentor_id
  ) then
    raise exception 'Mentor non assigné à cet incubé.' using errcode = '42501';
  end if;

  return query
  select a.date_time
  from public.appointments a
  where a.mentor_id = p_mentor_id
    and a.status in ('pending', 'accepted')
    and a.date_time >= now()
  order by a.date_time;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. Event-driven notification engine (triggers)
-- -----------------------------------------------------------------------------
create or replace function public.notify_appointment_request()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_subject text;
begin
  if new.status = 'pending' and new.mentor_id is not null then
    v_subject := left(
      coalesce(
        nullif(btrim(new.agenda_notes), ''),
        nullif(btrim(new.incube_message), ''),
        'Sujet non précisé'
      ),
      300
    );
    insert into public.notifications (user_id, kind, title, body, entity_id)
    values (
      new.mentor_id,
      'appointment',
      'Nouvelle demande de rendez-vous',
      'Un incubé demande une session de mentorat. Ordre du jour : ' || v_subject,
      new.id
    );
  end if;
  return new;
end;
$$;

drop trigger if exists appointment_request_notification on public.appointments;
create trigger appointment_request_notification
  after insert on public.appointments
  for each row execute function public.notify_appointment_request();

create or replace function public.notify_appointment_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
begin
  if new.status is distinct from old.status then
    if new.status = 'accepted' then
      if new.incube_id is not null then
        insert into public.notifications (user_id, kind, title, body, entity_id)
        values (
          new.incube_id,
          'appointment',
          'Session confirmée',
          'Votre session de mentorat est confirmée. Retrouvez les détails et le lien de visioconférence dans votre espace Mentorat.',
          new.id
        );
      end if;
    elsif new.status = 'rejected' and old.status = 'pending' then
      if new.incube_id is not null then
        insert into public.notifications (user_id, kind, title, body, entity_id)
        values (
          new.incube_id,
          'appointment',
          'Session refusée',
          'Votre demande de session de mentorat a été refusée. Vous pouvez proposer un autre créneau.',
          new.id
        );
      end if;
    elsif new.status = 'cancelled' and old.status in ('pending', 'accepted') then
      if v_actor is not null and v_actor = new.incube_id then
        if new.mentor_id is not null then
          insert into public.notifications (user_id, kind, title, body, entity_id)
          values (new.mentor_id, 'appointment', 'Session annulée',
                  'Votre incubé a annulé la session de mentorat.', new.id);
        end if;
      elsif v_actor is not null and v_actor = new.mentor_id then
        if new.incube_id is not null then
          insert into public.notifications (user_id, kind, title, body, entity_id)
          values (new.incube_id, 'appointment', 'Session annulée',
                  'Votre mentor a annulé la session de mentorat.', new.id);
        end if;
      else
        if new.incube_id is not null then
          insert into public.notifications (user_id, kind, title, body, entity_id)
          values (new.incube_id, 'appointment', 'Session annulée',
                  'L’équipe PathForge a annulé cette session de mentorat.', new.id);
        end if;
        if new.mentor_id is not null then
          insert into public.notifications (user_id, kind, title, body, entity_id)
          values (new.mentor_id, 'appointment', 'Session annulée',
                  'L’équipe PathForge a annulé cette session de mentorat.', new.id);
        end if;
      end if;
    end if;
  elsif new.status = 'accepted'
        and new.incube_id is not null
        and new.meet_link is not null
        and new.meet_link is distinct from old.meet_link then
    insert into public.notifications (user_id, kind, title, body, entity_id)
    values (
      new.incube_id,
      'appointment',
      'Lien de session disponible',
      'Le lien de visioconférence de votre session de mentorat est disponible dans votre espace Mentorat.',
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists appointment_status_notification on public.appointments;
create trigger appointment_status_notification
  after update of status, meet_link on public.appointments
  for each row execute function public.notify_appointment_status_change();

-- Deliverable submitted -> notify the mentor (kind aligned on 'deliverable')
create or replace function public.notify_mentor_of_new_deliverable()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.notifications (user_id, kind, title, body, entity_id)
  select
    p.mentor_id,
    'deliverable',
    'Nouveau livrable déposé',
    'Un incubé a déposé un nouveau livrable à évaluer pour le projet « ' || p.title || ' ».',
    new.id
  from public.projects p
  where p.id = new.project_id
    and p.mentor_id is not null;
  return new;
end;
$$;

revoke all on function public.notify_mentor_of_new_deliverable() from public, anon, authenticated;

-- Deliverable evaluated -> notify the incubé
create or replace function public.notify_incube_of_mentor_feedback()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.feedback_mentor is not null
     and new.feedback_mentor is distinct from old.feedback_mentor then
    insert into public.notifications (user_id, kind, title, body, entity_id)
    select
      p.incube_id,
      'deliverable',
      'Livrable évalué par votre mentor',
      'Votre mentor a évalué votre livrable. Consultez son retour dans votre espace projet.',
      new.id
    from public.projects p
    where p.id = new.project_id
      and p.incube_id is not null;
  end if;
  return new;
end;
$$;

revoke all on function public.notify_incube_of_mentor_feedback() from public, anon, authenticated;

drop trigger if exists deliverable_feedback_notification on public.deliverables;
create trigger deliverable_feedback_notification
  after update of feedback_mentor on public.deliverables
  for each row execute function public.notify_incube_of_mentor_feedback();

revoke all on function public.notify_appointment_request() from public, anon, authenticated;
revoke all on function public.notify_appointment_status_change() from public, anon, authenticated;

-- submit_mentor_feedback no longer inserts a notification directly: the
-- deliverable feedback trigger above owns it (avoids duplicates on any path).
create or replace function public.submit_mentor_feedback(
  p_deliverable_id uuid,
  p_feedback text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_deliverable public.deliverables%rowtype;
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'mentor' and status = 'active'
  ) then
    raise exception 'Mentor actif requis.' using errcode = '42501';
  end if;
  if p_feedback is null or char_length(btrim(p_feedback)) not between 1 and 3000 then
    raise exception 'Le feedback doit contenir entre 1 et 3000 caractères.'
      using errcode = '22023';
  end if;

  update public.deliverables d
  set feedback_mentor = p_feedback
  from public.projects p
  where d.id = p_deliverable_id
    and p.id = d.project_id
    and p.mentor_id = auth.uid()
  returning d.* into updated_deliverable;

  if not found then
    raise exception 'Livrable introuvable.' using errcode = 'P0002';
  end if;

  return to_jsonb(updated_deliverable);
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Read receipts — server-side NOW() for "Tout marquer comme lu"
-- -----------------------------------------------------------------------------
create or replace function public.mark_all_notifications_read()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  update public.notifications
  set read_at = now()
  where user_id = auth.uid()
    and read_at is null;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. Grants
-- -----------------------------------------------------------------------------
grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert, delete on public.mentor_availability to authenticated;
grant select on public.appointments to authenticated;
grant update on public.appointments to authenticated;

revoke all on function public.book_mentor_slot(uuid, timestamptz, text) from public, anon;
grant execute on function public.book_mentor_slot(uuid, timestamptz, text) to authenticated;

revoke all on function public.propose_mentor_appointment(uuid, timestamptz, text) from public, anon;
grant execute on function public.propose_mentor_appointment(uuid, timestamptz, text) to authenticated;

revoke all on function public.update_mentor_appointment(uuid, text, text) from public, anon;
grant execute on function public.update_mentor_appointment(uuid, text, text) to authenticated;

revoke all on function public.cancel_appointment(uuid) from public, anon;
grant execute on function public.cancel_appointment(uuid) to authenticated;

revoke all on function public.get_mentor_booked_slots(uuid) from public, anon;
grant execute on function public.get_mentor_booked_slots(uuid) to authenticated;

revoke all on function public.submit_mentor_feedback(uuid, text) from public, anon;
grant execute on function public.submit_mentor_feedback(uuid, text) to authenticated;

revoke all on function public.mark_all_notifications_read() from public, anon;
grant execute on function public.mark_all_notifications_read() to authenticated;

-- -----------------------------------------------------------------------------
-- 7. Realtime publication
-- -----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  foreach tbl in array array['appointments', 'mentor_availability', 'notifications']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;

commit;
