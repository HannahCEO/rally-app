-- Phase 2: the owners' dashboard.
-- Run this AFTER 0001, in the Supabase SQL editor.
-- Every owner action goes through one of the functions below. Each one checks that the caller is an owner
-- and writes the Activity log in the same step, so an action can't happen without being logged.

-- ---------- New columns ----------
alter table profiles add column suspended_until timestamptz;
alter table applications add column checklist jsonb;          -- what the owner ticked when deciding
alter table owner_log add column subject_user uuid references profiles(id) on delete set null;
alter table owner_log add column subject_gathering uuid references gatherings(id) on delete set null;
create index owner_log_created on owner_log (created_at desc);

-- Owners write the log only through the functions below, never directly.
drop policy "owners write log" on owner_log;

-- Owners change things only through the functions below, so every change is logged.
-- They can still read everything they need. (The Supabase SQL editor is unaffected.)
drop policy "owners decide applications" on applications;
drop policy "owners edit profiles" on profiles;
drop policy "owners manage gatherings" on gatherings;
create policy "owners see gatherings" on gatherings for select using (is_owner());
drop policy "owners handle reports" on reports;
create policy "owners read reports" on reports for select using (is_owner());
drop policy "owners change settings" on settings;

-- ---------- Helpers ----------
create function full_name(p profiles) returns text language sql immutable as $$
  select trim(p.first_name || ' ' || p.last_name)
$$;

create function require_owner() returns uuid language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not is_owner() then raise exception 'Owners only'; end if;
  return auth.uid();
end $$;

create function write_log(p_action text, p_note text, p_user uuid, p_gathering uuid) returns void
language sql security definer set search_path = public as $$
  insert into owner_log (owner, action, note, subject_user, subject_gathering)
  values (auth.uid(), p_action, nullif(trim(p_note), ''), p_user, p_gathering)
$$;
revoke all on function write_log(text, text, uuid, uuid) from public, anon, authenticated;

-- Suspensions end by themselves after 30 days. Safe for anyone to call: it only restores expired suspensions.
create function expire_suspensions() returns void language sql security definer set search_path = public as $$
  update profiles set status = 'member', suspended_until = null
  where status = 'suspended' and suspended_until is not null and suspended_until <= now()
$$;
revoke all on function expire_suspensions() from public, anon;
grant execute on function expire_suspensions() to authenticated;

-- ---------- Applications ----------
-- Everything an owner needs to review an application, including the applicant's email (which lives in auth.users).
create function owner_applications()
returns table (
  id uuid, user_id uuid, email text, first_name text, last_name text, title text, city text, age int,
  linkedin text, instagram text, invited_by text, interests text[], note text, status application_status,
  checklist jsonb, decided_by_name text, decided_at timestamptz, created_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_owner();
  return query
    select a.id, a.user_id, u.email::text, p.first_name, p.last_name, p.title, p.city,
           extract(year from age(current_date, p.date_of_birth))::int,
           p.linkedin, p.instagram, p.invited_by, a.interests, a.note, a.status,
           a.checklist, full_name(o), a.decided_at, a.created_at
    from applications a
    join profiles p on p.id = a.user_id
    left join auth.users u on u.id = a.user_id
    left join profiles o on o.id = a.decided_by
    order by a.created_at;
end $$;

-- Approve, waitlist, decline, or move back to pending. Returns who to email.
-- Approving requires the full review checklist: same standard for every applicant.
create function owner_decide_application(p_application uuid, p_decision application_status, p_note text, p_checklist jsonb)
returns table (email text, first_name text)
language plpgsql security definer set search_path = public as $$
declare
  a applications;
  p profiles;
  verb text;
begin
  perform require_owner();
  select * into a from applications where id = p_application for update;
  if a.id is null then raise exception 'Application not found'; end if;
  select * into p from profiles where id = a.user_id for update;

  if p_decision = 'approved' then
    if a.status = 'approved' then raise exception 'Already approved'; end if;
    if not (coalesce((p_checklist->>'linkedin')::boolean, false) and coalesce((p_checklist->>'age')::boolean, false)
            and coalesce((p_checklist->>'referred')::boolean, false) and coalesce((p_checklist->>'city')::boolean, false)) then
      raise exception 'Tick every item on the checklist before approving';
    end if;
    if p.date_of_birth > current_date - interval '21 years' then raise exception 'Applicant is under 21'; end if;
    update profiles set status = 'member' where id = p.id;
    verb := 'approved';
  elsif p_decision = 'waitlisted' then
    if a.status = 'approved' then raise exception 'Already approved. Use Members to change their membership.'; end if;
    verb := 'waitlisted';
  elsif p_decision = 'declined' then
    if a.status = 'approved' then raise exception 'Already approved. Use Members to change their membership.'; end if;
    verb := 'declined';
  else  -- pending
    if a.status = 'approved' then raise exception 'Already approved. Use Members to change their membership.'; end if;
    verb := 'moved back to pending';
  end if;

  update applications set status = p_decision, decided_by = auth.uid(), decided_at = now(),
    decision_note = nullif(trim(p_note), ''), checklist = p_checklist
  where id = a.id;

  perform write_log(verb || ' ' || full_name(p) || '’s application', p_note, p.id, null);

  return query select u.email::text, p.first_name from auth.users u where u.id = p.id;
end $$;

-- ---------- Members ----------
-- Warn, suspend for 30 days, remove, or restore. Owners can't act on themselves or on other owners.
create function owner_member_action(p_user uuid, p_action text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare
  p profiles;
begin
  perform require_owner();
  select * into p from profiles where id = p_user for update;
  if p.id is null then raise exception 'Member not found'; end if;
  if p.id = auth.uid() then raise exception 'You can’t do that to your own account'; end if;
  if p.is_owner then raise exception 'Owners can’t be changed from the dashboard'; end if;
  if p.status = 'applicant' then raise exception 'This person is not a member yet'; end if;

  if p_action = 'warn' then
    update profiles set status = 'warned' where id = p.id;
    insert into notifications (user_id, body, target)
      values (p.id, 'A note from the Rally team: please keep to the club rules. Repeated problems can lose you your membership.', 'warning');
    perform write_log('sent ' || full_name(p) || ' a warning', p_note, p.id, null);
  elsif p_action = 'suspend' then
    update profiles set status = 'suspended', suspended_until = now() + interval '30 days' where id = p.id;
    perform write_log('suspended ' || full_name(p) || ' for 30 days', p_note, p.id, null);
  elsif p_action = 'remove' then
    update profiles set status = 'removed', suspended_until = null where id = p.id;
    perform write_log('removed ' || full_name(p) || ' from Rally', p_note, p.id, null);
  elsif p_action = 'restore' then
    update profiles set status = 'member', suspended_until = null where id = p.id;
    perform write_log('restored ' || full_name(p) || '’s membership', p_note, p.id, null);
  else
    raise exception 'Unknown action';
  end if;
end $$;

-- ---------- Gatherings ----------
create function owner_set_gathering_hidden(p_gathering uuid, p_hidden boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare
  g gatherings;
begin
  perform require_owner();
  select * into g from gatherings where id = p_gathering for update;
  if g.id is null then raise exception 'Gathering not found'; end if;
  if p_hidden and g.status <> 'live' then raise exception 'Only live gatherings can be hidden'; end if;
  if not p_hidden and g.status <> 'hidden' then raise exception 'This gathering is not hidden'; end if;
  update gatherings set status = case when p_hidden then 'hidden'::gathering_status else 'live'::gathering_status end where id = g.id;
  perform write_log(case when p_hidden then 'hid' else 'restored' end || ' the gathering “' || g.title || '”', p_note, null, g.id);
end $$;

-- ---------- Safety reports ----------
create function owner_reports()
returns table (
  id uuid, reason text, details text, status report_status, outcome text, created_at timestamptz, resolved_at timestamptz,
  reporter_name text, subject_user uuid, subject_name text, subject_status member_status,
  subject_gathering uuid, gathering_title text, gathering_host_name text, resolved_by_name text
)
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_owner();
  return query
    select r.id, r.reason, r.details, r.status, r.outcome, r.created_at, r.resolved_at,
           full_name(rp), r.subject_user, full_name(sp), sp.status,
           r.subject_gathering, g.title, full_name(hp), full_name(op)
    from reports r
    left join profiles rp on rp.id = r.reporter
    left join profiles sp on sp.id = r.subject_user
    left join gatherings g on g.id = r.subject_gathering
    left join profiles hp on hp.id = g.host
    left join profiles op on op.id = r.resolved_by
    order by (r.status = 'open') desc, r.created_at;
end $$;

-- Resolve a report, optionally acting on the member or gathering in the same step.
-- The reporter gets a short update. The reported member is never told who reported them.
create function owner_resolve_report(p_report uuid, p_action text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare
  r reports;
  v_outcome text;
  v_subject text;
begin
  perform require_owner();
  select * into r from reports where id = p_report for update;
  if r.id is null then raise exception 'Report not found'; end if;
  if r.status = 'resolved' then raise exception 'Already resolved'; end if;

  if p_action in ('warn', 'suspend', 'remove') then
    if r.subject_user is null then raise exception 'This report is not about a member'; end if;
    perform owner_member_action(r.subject_user, p_action, p_note);
    v_outcome := case p_action when 'warn' then 'Warning sent' when 'suspend' then 'Suspended for 30 days' else 'Removed from Rally' end;
  elsif p_action = 'hide' then
    if r.subject_gathering is null then raise exception 'This report is not about a gathering'; end if;
    if (select status from gatherings where id = r.subject_gathering) = 'live' then
      perform owner_set_gathering_hidden(r.subject_gathering, true, p_note);
    end if;
    v_outcome := 'Gathering hidden';
  elsif p_action = 'dismiss' then
    v_outcome := 'No action needed';
  else
    raise exception 'Unknown action';
  end if;

  update reports set status = 'resolved', outcome = v_outcome, resolved_by = auth.uid(), resolved_at = now() where id = r.id;

  select coalesce((select full_name(p) from profiles p where p.id = r.subject_user),
                  (select '“' || g.title || '”' from gatherings g where g.id = r.subject_gathering),
                  'a general problem') into v_subject;
  perform write_log('resolved a ' || lower(r.reason) || ' report about ' || v_subject || ': ' || lower(v_outcome), p_note,
                    r.subject_user, r.subject_gathering);

  insert into notifications (user_id, body, target)
    values (r.reporter, 'Thank you for your report. A person on the Rally team has reviewed it.', 'report');
end $$;

-- ---------- Settings ----------
create function owner_set_prices(p_monthly int, p_annual int) returns void
language plpgsql security definer set search_path = public as $$
declare
  cur jsonb;
begin
  perform require_owner();
  if p_monthly is null or p_annual is null or p_monthly < 1 or p_annual < 1 or p_monthly > 10000 or p_annual > 100000 then
    raise exception 'Enter both prices';
  end if;
  select value into cur from settings where key = 'prices';
  update settings set value = coalesce(cur, '{}'::jsonb) || jsonb_build_object('monthly', p_monthly, 'annual', p_annual)
  where key = 'prices';
  perform write_log('changed prices to €' || p_monthly || ' a month and €' || p_annual || ' a year', null, null, null);
end $$;

-- ---------- Who may call what ----------
do $$
declare f text;
begin
  foreach f in array array[
    'require_owner()', 'owner_applications()', 'owner_decide_application(uuid, application_status, text, jsonb)',
    'owner_member_action(uuid, text, text)', 'owner_set_gathering_hidden(uuid, boolean, text)', 'owner_reports()',
    'owner_resolve_report(uuid, text, text)', 'owner_set_prices(int, int)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
