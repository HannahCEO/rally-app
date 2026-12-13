-- Rally database schema for Supabase (Postgres).
-- Starting point: Claude Code extends this per phase. Keep row-level security (RLS) on every table.
-- Run in the Supabase SQL editor, or as the first migration.

create extension if not exists "pgcrypto";

-- ---------- Types ----------
create type member_status as enum ('applicant', 'member', 'warned', 'suspended', 'removed');
create type application_status as enum ('pending', 'approved', 'waitlisted', 'declined');
create type entry_mode as enum ('approve', 'open');
create type gathering_status as enum ('live', 'hidden', 'cancelled', 'done');
create type seat_status as enum ('requested', 'confirmed', 'waitlist', 'declined', 'cancelled');
create type report_status as enum ('open', 'resolved');

-- ---------- Profiles (one per auth user) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  title text,                      -- role and company
  company text,                    -- used for "hide me from members at my company"
  industry text,
  city text not null default 'Milan',
  date_of_birth date not null,
  linkedin text,
  instagram text,
  invited_by text,
  bio text check (char_length(bio) <= 90),
  open_to text[] not null default '{}',
  photos text[] not null default '{}' check (cardinality(photos) <= 5),  -- storage paths, first = main
  status member_status not null default 'applicant',
  is_owner boolean not null default false,   -- set by hand in the dashboard SQL editor, never from the app
  plan text,                                 -- 'monthly' | 'annual' | 'free'
  free_until date,                           -- owner-granted free membership end
  hide_from_company boolean not null default true,
  show_industry boolean not null default true,
  push_token text,
  no_shows int not null default 0,
  created_at timestamptz not null default now()
);

-- 21+ rule, enforced in the database (a CHECK can't use current_date, so use a trigger)
create function enforce_min_age() returns trigger language plpgsql as $$
begin
  if new.date_of_birth > (current_date - interval '21 years') then
    raise exception 'Rally members must be 21 or older';
  end if;
  return new;
end $$;
create trigger profiles_min_age before insert or update of date_of_birth on profiles
  for each row execute function enforce_min_age();

-- Members cannot promote themselves: only owners may change status, is_owner, plan, free_until, no_shows
create function protect_profile_fields() returns trigger language plpgsql security definer as $$
begin
  if not is_owner() and (
     new.status is distinct from old.status or new.is_owner is distinct from old.is_owner or
     new.plan is distinct from old.plan or new.free_until is distinct from old.free_until or
     new.no_shows is distinct from old.no_shows) then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;


-- ---------- Applications ----------
create table applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  interests text[] not null check (cardinality(interests) >= 2),
  note text not null,
  accepted_rules boolean not null check (accepted_rules),
  accepted_terms boolean not null check (accepted_terms),
  status application_status not null default 'pending',
  decided_by uuid references profiles(id),
  decision_note text,                 -- visible to owners only
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- ---------- Blocks ----------
create table blocks (
  blocker uuid not null references profiles(id) on delete cascade,
  blocked uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

-- ---------- Gatherings ----------
create table gatherings (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references profiles(id) on delete cascade,
  city text not null default 'Milan',
  title text not null,
  type text not null,                -- Lounge evenings | Sports | Dinner | Culture | Business
  starts_at timestamptz not null,
  place text not null,
  seats int not null check (seats between 2 and 50),
  mode entry_mode not null default 'approve',
  photo text,                        -- storage path
  status gathering_status not null default 'live',
  created_at timestamptz not null default now()
);

create table seats (
  gathering_id uuid not null references gatherings(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  status seat_status not null,
  attended boolean,                  -- set after the gathering (feedback or host)
  created_at timestamptz not null default now(),
  primary key (gathering_id, user_id)
);

-- ---------- Messages ----------
create table conversations (
  id uuid primary key default gen_random_uuid(),
  gathering_id uuid references gatherings(id) on delete cascade,   -- null = direct message
  created_at timestamptz not null default now()
);
create table conversation_members (
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  primary key (conversation_id, user_id)
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- ---------- Safety ----------
create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references profiles(id) on delete cascade,
  subject_user uuid references profiles(id) on delete set null,
  subject_gathering uuid references gatherings(id) on delete set null,
  reason text not null,
  details text,
  status report_status not null default 'open',
  outcome text,
  resolved_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---------- Feedback after gatherings ----------
create table feedback (
  gathering_id uuid not null references gatherings(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  went boolean not null,
  sit_again text check (sit_again in ('Definitely','Maybe','No')),
  note text,
  felt_unsafe boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (gathering_id, user_id)
);

-- ---------- Notifications ----------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  target text,                       -- e.g. 'gathering:<id>', 'requests:<id>', 'feedback:<id>'
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Owners ----------
create table owner_log (
  id bigint generated always as identity primary key,
  owner uuid not null references profiles(id),
  action text not null,
  note text,
  created_at timestamptz not null default now()
);
create table settings (
  key text primary key,
  value jsonb not null
);
insert into settings (key, value) values
  ('prices', '{"monthly": 45, "annual": 450, "currency": "EUR"}'),
  ('cities', '[{"name":"Milan","status":"live"},{"name":"Turin","status":"soon"},{"name":"Rome","status":"planned"}]');

-- ---------- Helper functions ----------
create function is_owner() returns boolean language sql stable security definer as $$
  select coalesce((select is_owner from profiles where id = auth.uid()), false)
$$;
create function is_member() returns boolean language sql stable security definer as $$
  select coalesce((select status in ('member','warned') from profiles where id = auth.uid()), false)
$$;
create function is_participant(conv uuid) returns boolean language sql stable security definer as $$
  select exists (select 1 from conversation_members where conversation_id = conv and user_id = auth.uid())
$$;
create function is_blocked(a uuid, b uuid) returns boolean language sql stable security definer as $$
  select exists (select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a))
$$;

create trigger profiles_protect before update on profiles
  for each row execute function protect_profile_fields();

-- ======================================================================
-- Row-level security
-- ======================================================================
alter table profiles enable row level security;
alter table applications enable row level security;
alter table blocks enable row level security;
alter table gatherings enable row level security;
alter table seats enable row level security;
alter table conversations enable row level security;
alter table conversation_members enable row level security;
alter table messages enable row level security;
alter table reports enable row level security;
alter table feedback enable row level security;
alter table notifications enable row level security;
alter table owner_log enable row level security;
alter table settings enable row level security;

-- Profiles: you see yourself; members see other active members they haven't blocked (and who haven't blocked them);
-- owners see everyone. Date of birth stays private: expose age through a view if needed.
create policy "own profile" on profiles for select using (id = auth.uid());
create policy "members see members" on profiles for select using (
  is_member() and status in ('member','warned') and not is_blocked(auth.uid(), id));
create policy "owners see all profiles" on profiles for select using (is_owner());
create policy "create own profile" on profiles for insert with check (id = auth.uid() and status = 'applicant' and not is_owner);
create policy "edit own profile" on profiles for update using (id = auth.uid());
create policy "owners edit profiles" on profiles for update using (is_owner());

-- Applications: applicant sees and creates their own; owners see and decide all.
create policy "own application" on applications for select using (user_id = auth.uid());
create policy "submit application" on applications for insert with check (user_id = auth.uid() and status = 'pending');
create policy "owners read applications" on applications for select using (is_owner());
create policy "owners decide applications" on applications for update using (is_owner());

-- Blocks: you manage your own.
create policy "own blocks" on blocks for all using (blocker = auth.uid()) with check (blocker = auth.uid());

-- Gatherings: members see live gatherings except from blocked hosts; hosts manage their own; owners manage all.
create policy "members see gatherings" on gatherings for select using (
  is_member() and (status = 'live' or host = auth.uid()) and not is_blocked(auth.uid(), host));
create policy "members host" on gatherings for insert with check (is_member() and host = auth.uid());
create policy "hosts edit own" on gatherings for update using (host = auth.uid());
create policy "owners manage gatherings" on gatherings for all using (is_owner());

-- Seats: you see your own seat; hosts see seats for their gatherings; members request for themselves.
-- Approving, waitlist promotion and seat limits should run in a security-definer function, not from the client.
create policy "own seat" on seats for select using (user_id = auth.uid());
create policy "host sees seats" on seats for select using (
  exists (select 1 from gatherings g where g.id = gathering_id and g.host = auth.uid()));
create policy "request seat" on seats for insert with check (
  user_id = auth.uid() and is_member() and status in ('requested','waitlist'));
create policy "cancel own seat" on seats for update using (user_id = auth.uid());
create policy "owners see seats" on seats for select using (is_owner());

-- Conversations and messages: only participants. Owners do NOT read private messages by default;
-- add a reviewed, logged exception for reported threads if your lawyer approves it.
-- is_participant() is security definer so these policies don't recurse into conversation_members' own RLS.
create policy "participants see conversations" on conversations for select using (is_participant(conversations.id));
create policy "participants see members" on conversation_members for select using (is_participant(conversation_members.conversation_id));
create policy "participants read messages" on messages for select using (is_participant(messages.conversation_id));
create policy "participants send messages" on messages for insert with check (
  sender = auth.uid() and is_member() and is_participant(messages.conversation_id));

-- Reports: anyone signed in can file; only owners read and resolve. Reporters stay anonymous to the reported person.
create policy "file report" on reports for insert with check (reporter = auth.uid());
create policy "owners handle reports" on reports for all using (is_owner());

-- Feedback: members write their own; only owners read.
create policy "write own feedback" on feedback for insert with check (user_id = auth.uid());
create policy "owners read feedback" on feedback for select using (is_owner());

-- Notifications: your own only.
create policy "own notifications" on notifications for select using (user_id = auth.uid());
create policy "mark own read" on notifications for update using (user_id = auth.uid());

-- Owner log and settings.
create policy "owners read log" on owner_log for select using (is_owner());
create policy "owners write log" on owner_log for insert with check (is_owner() and owner = auth.uid());
create policy "everyone reads settings" on settings for select using (auth.uid() is not null);
create policy "owners change settings" on settings for update using (is_owner());

-- ---------- Storage (create these buckets in the Supabase dashboard) ----------
-- 'profile-photos' (private): members read photos of visible members; users write only under their own folder <user_id>/...
-- 'gathering-photos' (private): members read; hosts write under <gathering_id>/...
