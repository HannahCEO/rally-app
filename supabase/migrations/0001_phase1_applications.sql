-- Phase 1: accounts and applications.
-- Run this AFTER schema.sql, in the Supabase SQL editor.
-- It only adds rules and tightens security; it never loosens anything in schema.sql.

-- ---------- Sensible size limits on what applicants type ----------
alter table profiles
  add constraint profiles_first_name_len check (char_length(first_name) between 1 and 60),
  add constraint profiles_last_name_len  check (char_length(last_name) between 1 and 60),
  add constraint profiles_title_len      check (title is null or char_length(title) <= 120),
  add constraint profiles_city_len       check (char_length(city) between 1 and 80),
  add constraint profiles_linkedin_len   check (linkedin is null or char_length(linkedin) <= 120),
  add constraint profiles_instagram_len  check (instagram is null or char_length(instagram) <= 60),
  add constraint profiles_invited_by_len check (invited_by is null or char_length(invited_by) <= 120);
alter table applications
  add constraint applications_note_len check (char_length(note) between 11 and 1500),
  add constraint applications_interests_max check (cardinality(interests) <= 16);

-- One application per person. Owners can delete it by hand if someone should reapply.
create unique index applications_one_per_user on applications (user_id);

-- ---------- Tighter insert rules ----------
-- A new profile can't arrive with a plan, a free membership or a no-show count already filled in.
drop policy "create own profile" on profiles;
create policy "create own profile" on profiles for insert with check (
  id = auth.uid() and status = 'applicant' and not is_owner
  and plan is null and free_until is null and no_shows = 0);

-- An applicant can't fill in the owners' decision fields.
drop policy "submit application" on applications;
create policy "submit application" on applications for insert with check (
  user_id = auth.uid() and status = 'pending'
  and decided_by is null and decision_note is null and decided_at is null);

-- decision_note is "visible to owners only", so applicants no longer read the application row directly.
-- They see only their status, through my_application() below.
drop policy "own application" on applications;

create function my_application() returns table (status application_status, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.status, a.created_at from applications a where a.user_id = auth.uid()
$$;

-- ---------- Submit an application in one step ----------
-- Creates (or updates) the applicant's own profile and files the application together,
-- so a half-finished submission can't leave things in a broken state.
create function submit_application(
  p_first_name text, p_last_name text, p_title text, p_city text, p_date_of_birth date,
  p_linkedin text, p_instagram text, p_invited_by text,
  p_interests text[], p_note text, p_accepted_rules boolean, p_accepted_terms boolean
) returns application_status
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  existing member_status;
begin
  if uid is null then raise exception 'Sign in first'; end if;
  if not coalesce(p_accepted_rules, false) or not coalesce(p_accepted_terms, false) then
    raise exception 'Accept the club rules and the terms to apply';
  end if;
  if coalesce(cardinality(p_interests), 0) < 2 then raise exception 'Pick at least two interests'; end if;
  if nullif(trim(p_linkedin), '') is null then raise exception 'LinkedIn is required'; end if;
  if exists (select 1 from applications where user_id = uid) then
    raise exception 'You have already applied';
  end if;

  select status into existing from profiles where id = uid;
  if existing is not null and existing <> 'applicant' then raise exception 'You are already a member'; end if;

  -- The 21+ trigger on profiles rejects anyone younger.
  insert into profiles (id, first_name, last_name, title, city, date_of_birth, linkedin, instagram, invited_by, open_to)
  values (uid, trim(p_first_name), trim(p_last_name), nullif(trim(p_title), ''), trim(p_city), p_date_of_birth,
          trim(p_linkedin), nullif(trim(p_instagram), ''), nullif(trim(p_invited_by), ''), p_interests)
  on conflict (id) do update set
    first_name = excluded.first_name, last_name = excluded.last_name, title = excluded.title,
    city = excluded.city, date_of_birth = excluded.date_of_birth, linkedin = excluded.linkedin,
    instagram = excluded.instagram, invited_by = excluded.invited_by, open_to = excluded.open_to;

  insert into applications (user_id, interests, note, accepted_rules, accepted_terms)
  values (uid, p_interests, trim(p_note), p_accepted_rules, p_accepted_terms);

  return 'pending';
end $$;

-- Only signed-in people may call these. Nobody signed out.
revoke all on function submit_application(text, text, text, text, date, text, text, text, text[], text, boolean, boolean) from public, anon;
grant execute on function submit_application(text, text, text, text, date, text, text, text, text[], text, boolean, boolean) to authenticated;
revoke all on function my_application() from public, anon;
grant execute on function my_application() to authenticated;

-- ---------- Let the real owners set things by hand in the SQL editor ----------
-- schema.sql's version blocked EVERY change to status/is_owner/plan unless the person was already an owner,
-- which also blocked the first owner being set by hand in the Supabase SQL editor.
-- Now: requests coming from the app (roles anon/authenticated) are still blocked unless they are from an owner;
-- trusted direct database access (SQL editor, server functions) is allowed.
create or replace function protect_profile_fields() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') and not is_owner() and (
     new.status is distinct from old.status or new.is_owner is distinct from old.is_owner or
     new.plan is distinct from old.plan or new.free_until is distinct from old.free_until or
     new.no_shows is distinct from old.no_shows) then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
