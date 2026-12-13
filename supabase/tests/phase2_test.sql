-- Phase 2 security tests: owner actions and the activity log.
\set ON_ERROR_STOP on
\set QUIET on
-- People (phase1_test.sql already created owner ...ff and applicant ...0a with a pending application)
insert into auth.users values
  ('00000000-0000-0000-0000-000000000011', 'm1@test'),
  ('00000000-0000-0000-0000-000000000012', 'm2@test'),
  ('00000000-0000-0000-0000-0000000000fe', 'owner2@test');
insert into profiles (id, first_name, last_name, date_of_birth, status) values
  ('00000000-0000-0000-0000-000000000011', 'Marco', 'Bellini', '1979-01-01', 'member'),
  ('00000000-0000-0000-0000-000000000012', 'Leo', 'Bianchi', '1990-01-01', 'member');
insert into profiles (id, first_name, last_name, date_of_birth, status, is_owner) values
  ('00000000-0000-0000-0000-0000000000fe', 'Paola', 'Partner', '1982-01-01', 'member', true);
insert into gatherings (id, host, title, type, starts_at, place, seats) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000011', 'Padel doubles', 'Sports', now() + interval '2 days', 'Padel Club', 4);
insert into reports (id, reporter, subject_user, reason, details) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000012', 'Spam or selling', 'Pitched insurance');

-- 1. Members and applicants can't use owner functions or write the log
begin;
select test_as('00000000-0000-0000-0000-000000000011');
select expect_error($$select * from owner_applications()$$, 'owners only');
select expect_error($$select * from owner_reports()$$, 'owners only');
select expect_error($$select owner_member_action('00000000-0000-0000-0000-000000000012', 'remove', null)$$, 'owners only');
select expect_error($$select owner_set_gathering_hidden('00000000-0000-0000-0000-0000000000a1', true, null)$$, 'owners only');
select expect_error($$select owner_set_prices(1, 1)$$, 'owners only');
select expect_error($$select * from owner_decide_application((select id from applications limit 1), 'approved', null, '{}')$$, 'owners only');
select expect_error($$select write_log('x', null, null, null)$$, 'permission denied');
select expect_error($$insert into owner_log (owner, action) values (auth.uid(), 'fake')$$, 'row-level security');
select expect((select count(*) from owner_log) = 0, 'members cannot read the activity log');
select expect((select count(*) from reports) = 0, 'members cannot read reports');
rollback;

begin;
select test_as(null);
select expect_error($$select * from owner_applications()$$, 'permission denied');
select expect_error($$select expire_suspensions()$$, 'permission denied');
rollback;

-- 2. Owner reviews and decides applications
begin;
select test_as('00000000-0000-0000-0000-0000000000ff');
select expect((select email from owner_applications() where user_id = '00000000-0000-0000-0000-00000000000a') = 'a@test', 'owner sees applicant email');
select expect((select age from owner_applications() where user_id = '00000000-0000-0000-0000-00000000000a') >= 21, 'owner sees applicant age');
select expect_error($$select * from owner_decide_application((select id from applications where user_id = '00000000-0000-0000-0000-00000000000a'), 'approved', null, '{"linkedin":true,"age":true,"referred":false,"city":true}')$$, 'checklist');
select expect((select email from owner_decide_application((select id from applications where user_id = '00000000-0000-0000-0000-00000000000a'), 'approved', 'LinkedIn fine',
  '{"linkedin":true,"age":true,"referred":true,"city":true}')) = 'a@test', 'approve returns the email to write to');
select expect((select status from profiles where id = '00000000-0000-0000-0000-00000000000a') = 'member', 'approved applicant becomes a member');
select expect((select action from owner_log order by id desc limit 1) = 'approved Anna Rossi’s application', 'approval is in the activity log');
select expect((select note from owner_log order by id desc limit 1) = 'LinkedIn fine', 'owner note is in the log');
select expect_error($$select * from owner_decide_application((select id from applications where user_id = '00000000-0000-0000-0000-00000000000a'), 'declined', null, null)$$, 'already approved');
rollback;

begin;
select test_as('00000000-0000-0000-0000-0000000000ff');
select * from owner_decide_application((select id from applications where user_id = '00000000-0000-0000-0000-00000000000a'), 'declined', 'Not a fit', null);
select expect((select status from profiles where id = '00000000-0000-0000-0000-00000000000a') = 'applicant', 'declined applicant does not become a member');
select test_as('00000000-0000-0000-0000-00000000000a');
select expect((select status from my_application()) = 'declined', 'applicant sees declined status');
select expect((select count(*) from applications) = 0, 'applicant still cannot read the owner note');
rollback;

-- 3. Member actions
begin;
select test_as('00000000-0000-0000-0000-0000000000ff');
select owner_member_action('00000000-0000-0000-0000-000000000012', 'warn', 'Spam');
select expect((select status from profiles where id = '00000000-0000-0000-0000-000000000012') = 'warned', 'warn sets warned');
reset role;
select expect((select count(*) from notifications where user_id = '00000000-0000-0000-0000-000000000012') = 1, 'warned member gets a notification');
select test_as('00000000-0000-0000-0000-0000000000ff');
select owner_member_action('00000000-0000-0000-0000-000000000012', 'suspend', null);
select expect((select suspended_until::date from profiles where id = '00000000-0000-0000-0000-000000000012') = (now() + interval '30 days')::date, 'suspension lasts 30 days');
select owner_member_action('00000000-0000-0000-0000-000000000012', 'restore', null);
select expect((select status from profiles where id = '00000000-0000-0000-0000-000000000012') = 'member', 'restore sets member');
select expect_error($$select owner_member_action('00000000-0000-0000-0000-0000000000ff', 'remove', null)$$, 'own account');
select expect_error($$select owner_member_action('00000000-0000-0000-0000-0000000000fe', 'remove', null)$$, 'owners can');
select expect((select count(*) from owner_log where subject_user = '00000000-0000-0000-0000-000000000012') = 3, 'each member action is logged');
rollback;

-- 4. Suspensions end by themselves
begin;
update profiles set status = 'suspended', suspended_until = now() - interval '1 minute' where id = '00000000-0000-0000-0000-000000000012';
select test_as('00000000-0000-0000-0000-000000000011');
select expire_suspensions();
reset role;
select expect((select status from profiles where id = '00000000-0000-0000-0000-000000000012') = 'member', 'expired suspension is lifted');
rollback;

-- 5. Gatherings, reports, prices
begin;
select test_as('00000000-0000-0000-0000-0000000000ff');
select owner_set_gathering_hidden('00000000-0000-0000-0000-0000000000a1', true, 'Checking a report');
select expect((select status from gatherings where id = '00000000-0000-0000-0000-0000000000a1') = 'hidden', 'owner hides a gathering');
select owner_set_gathering_hidden('00000000-0000-0000-0000-0000000000a1', false, null);
select expect((select status from gatherings where id = '00000000-0000-0000-0000-0000000000a1') = 'live', 'owner restores a gathering');
select expect((select reporter_name from owner_reports() limit 1) = 'Marco Bellini', 'owner sees who reported');
select owner_resolve_report('00000000-0000-0000-0000-0000000000b1', 'suspend', 'Second time');
select expect((select status from reports where id = '00000000-0000-0000-0000-0000000000b1') = 'resolved', 'report resolved');
select expect((select status from profiles where id = '00000000-0000-0000-0000-000000000012') = 'suspended', 'report action suspends the member');
reset role;
select expect((select count(*) from notifications where user_id = '00000000-0000-0000-0000-000000000011') = 1, 'reporter gets an update');
select test_as('00000000-0000-0000-0000-0000000000ff');
select expect_error($$select owner_resolve_report('00000000-0000-0000-0000-0000000000b1', 'dismiss', null)$$, 'already resolved');
select owner_set_prices(50, 500);
select expect((select value->>'monthly' from settings where key = 'prices') = '50', 'owner changes prices');
select expect((select value->>'currency' from settings where key = 'prices') = 'EUR', 'currency is kept');
select expect_error($$select owner_set_prices(0, 500)$$, 'both prices');
select expect((select count(*) from owner_log) >= 4, 'owner reads the activity log');
update gatherings set status = 'hidden';
update settings set value = '{}' where key = 'prices';
update reports set status = 'open';
select expect((select count(*) from gatherings where status = 'hidden') = 0, 'owner cannot hide a gathering without the log');
select expect((select value->>'monthly' from settings where key = 'prices') = '50', 'owner cannot change settings without the log');
select expect((select status from reports where id = '00000000-0000-0000-0000-0000000000b1') = 'resolved', 'owner cannot reopen a report without the log');
rollback;

-- 6. The reported member never sees who reported them
begin;
select test_as('00000000-0000-0000-0000-000000000012');
select expect((select count(*) from reports) = 0, 'reported member cannot see reports');
select expect((select count(*) from notifications) = 0, 'reported member gets no notification about the reporter');
rollback;

\echo 'All Phase 2 security tests passed.'
