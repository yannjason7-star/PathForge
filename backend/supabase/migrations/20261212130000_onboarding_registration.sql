-- =============================================================================
-- ONBOARDING — self-service registration (Mission 3) & KYC review (Mission 4)
--
-- Why a SECURITY DEFINER RPC instead of direct INSERTs?
--   * `public.profiles` and `public.projects` deliberately have NO insert grant
--     nor insert policy for `authenticated` (only select/update). Opening them
--     would let a client forge its own role/status (e.g. self-promote to admin
--     or self-activate an incubé).
--   * `complete_onboarding()` validates the role, forces
--     incube -> 'pending' / mentor|entreprise -> 'active', and writes the
--     profile + project in a single transaction (atomic rollback on failure).
--
-- Apply order: run this file in the Supabase SQL editor (or `supabase db push`).
-- It is idempotent and can be replayed safely.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Dossier columns
-- -----------------------------------------------------------------------------
alter table public.projects
  add column if not exists sector text,
  add column if not exists needs text;

comment on column public.projects.sector is 'Secteur d''activité déclaré lors du dépôt de dossier.';
comment on column public.projects.needs is 'Besoins principaux déclarés lors du dépôt de dossier.';

alter table public.profiles
  add column if not exists expertise text,
  add column if not exists years_experience text,
  add column if not exists company_name text,
  add column if not exists "position" text,
  add column if not exists bio text;

comment on column public.profiles.expertise is 'Mentor : domaine d''expertise. Entreprise : secteur d''activité.';
comment on column public.profiles.bio is 'Mentor / entreprise : présentation ou objectifs de partenariat.';

-- -----------------------------------------------------------------------------
-- 2. Admin review — `rejected` becomes a valid terminal status
-- -----------------------------------------------------------------------------
create or replace function public.admin_update_profile(
  p_profile_id uuid,
  p_role text,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_profile public.profiles%rowtype;
begin
  if not public.is_active_admin() then
    raise exception 'Administrateur actif requis.' using errcode = '42501';
  end if;
  if p_role not in ('incube', 'mentor', 'entreprise', 'admin') then
    raise exception 'Rôle invalide.' using errcode = '22023';
  end if;
  if p_status not in ('active', 'pending', 'inactive', 'rejected') then
    raise exception 'Statut invalide.' using errcode = '22023';
  end if;

  update public.profiles
  set role = p_role, status = p_status
  where id = p_profile_id
  returning * into updated_profile;

  if not found then
    raise exception 'Profil introuvable.' using errcode = 'P0002';
  end if;
  return to_jsonb(updated_profile);
end;
$$;

revoke all on function public.admin_update_profile(uuid, text, text) from public, anon;
grant execute on function public.admin_update_profile(uuid, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Atomic onboarding
-- -----------------------------------------------------------------------------
create or replace function public.complete_onboarding(
  p_role text,
  p_first_name text,
  p_last_name text,
  p_project_title text default null,
  p_project_description text default null,
  p_project_sector text default null,
  p_project_needs text default null,
  p_expertise text default null,
  p_years_experience text default null,
  p_company_name text default null,
  p_position text default null,
  p_bio text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := coalesce(auth.jwt() ->> 'email', '');
  v_first_name text := nullif(btrim(coalesce(p_first_name, '')), '');
  v_last_name text := nullif(btrim(coalesce(p_last_name, '')), '');
  v_title text := nullif(btrim(coalesce(p_project_title, '')), '');
  v_status text;
  v_has_project boolean := false;
  v_profile public.profiles%rowtype;
  v_project public.projects%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;
  if p_role not in ('incube', 'mentor', 'entreprise') then
    raise exception 'Rôle invalide.' using errcode = '22023';
  end if;
  if v_first_name is null or char_length(v_first_name) > 80
     or v_last_name is null or char_length(v_last_name) > 80 then
    raise exception 'Nom ou prénom invalide.' using errcode = '22023';
  end if;
  if exists (select 1 from public.profiles where id = v_user_id) then
    raise exception 'Un profil existe déjà pour ce compte.' using errcode = '23505';
  end if;
  if p_role = 'incube' and (v_title is null or char_length(v_title) < 2) then
    raise exception 'Le titre du projet est requis.' using errcode = '22023';
  end if;

  -- Trusted server-side derivation: an incubé can never self-activate.
  v_status := case when p_role = 'incube' then 'pending' else 'active' end;

  insert into public.profiles (
    id, email, first_name, last_name, role, status,
    expertise, years_experience, company_name, "position", bio
  )
  values (
    v_user_id,
    nullif(v_email, ''),
    v_first_name,
    v_last_name,
    p_role,
    v_status,
    nullif(btrim(coalesce(p_expertise, '')), ''),
    nullif(btrim(coalesce(p_years_experience, '')), ''),
    nullif(btrim(coalesce(p_company_name, '')), ''),
    nullif(btrim(coalesce(p_position, '')), ''),
    nullif(btrim(coalesce(p_bio, '')), '')
  )
  returning * into v_profile;

  if p_role = 'incube' then
    insert into public.projects (
      title, description, incube_id, mentor_id, status, sector, needs
    )
    values (
      left(v_title, 120),
      nullif(btrim(coalesce(p_project_description, '')), ''),
      v_user_id,
      null,
      'idee',
      nullif(btrim(coalesce(p_project_sector, '')), ''),
      nullif(btrim(coalesce(p_project_needs, '')), '')
    )
    returning * into v_project;
    v_has_project := true;
  end if;

  return jsonb_build_object(
    'profile', to_jsonb(v_profile),
    'project', case when v_has_project then to_jsonb(v_project) else null end
  );
end;
$$;

revoke all on function public.complete_onboarding(
  text, text, text, text, text, text, text, text, text, text, text, text
) from public, anon;
grant execute on function public.complete_onboarding(
  text, text, text, text, text, text, text, text, text, text, text, text
) to authenticated;

commit;
