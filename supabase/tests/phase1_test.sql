-- Phase 1 security tests. Each block runs as a specific person and is rolled back.
\set ON_ERROR_STOP on
\set QUIET on
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'a@test'),   -- applicant A
  ('00000000-0000-0000-0000-00000000000b', 'b@test'),   -- applicant B
  ('00000000-0000-0000-0000-00000000000c', 'c@test'),   -- too young
  ('00000000-0000-0000-0000-0000000000ff', 'owner@test');
-- An owner, set by hand (as the real owner would in the SQL editor)
insert into profiles (id, first_name, last_name, date_of_birth, status, is_owner)
  values ('00000000-0000-0000-0000-0000000000ff', 'Olga', 'Owner', '1980-01-01', 'member', true);

-- 1. Signed-out visitors cannot apply
begin;
select test_as(null);
select expect_error($$select submit_application('X','Y','Role','Milan','1980-01-01','li','','',array['Padel','Golf'],'A long enough note.',true,true)$$, 'permission denied');
rollback;

-- 2. A applies successfully
begin;
select test_as('00000000-0000-0000-0000-00000000000a');
select expect(submit_application('Anna','Rossi','Partner, Rossi & Co','Milan','1985-06-01','annarossi','','Marco Bellini',
  array['Padel','Golf'],'I would bring good conversation.',true,true) = 'pending', 'applicant can submit');
select expect((select status from my_application()) = 'pending', 'applicant sees own status');
select expect((select count(*) from profiles) = 1, 'applicant sees only own profile (not the owner)');
select expect_error($$select submit_application('Anna','Rossi','x','Milan','1985-06-01','a','','',array['Padel','Golf'],'Second try here.',true,true)$$, 'already applied');
commit;

-- 3. Under 21 is refused by the database itself
begin;
select test_as('00000000-0000-0000-0000-00000000000c');
select expect_error(format($$select submit_application('Young','One','x','Milan',%L,'li','','',array['Padel','Golf'],'A long enough note.',true,true)$$,
  (current_date - interval '21 years' + interval '1 day')::date), '21 or older');
select expect(submit_application('Just','Old','x','Milan',(current_date - interval '21 years')::date,'li','','',
  array['Padel','Golf'],'A long enough note.',true,true) = 'pending', 'exactly 21 today is allowed');
rollback;

-- 4. Both switches and two interests are required
begin;
select test_as('00000000-0000-0000-0000-00000000000b');
select expect_error($$select submit_application('B','B','x','Milan','1980-01-01','li','','',array['Padel','Golf'],'A long enough note.',true,false)$$, 'accept');
select expect_error($$select submit_application('B','B','x','Milan','1980-01-01','li','','',array['Padel','Golf'],'A long enough note.',false,true)$$, 'accept');
select expect_error($$select submit_application('B','B','x','Milan','1980-01-01','li','','',array['Padel'],'A long enough note.',true,true)$$, 'two interests');
rollback;

-- 5. B cannot see A's profile or application, and cannot read applications directly
begin;
select test_as('00000000-0000-0000-0000-00000000000b');
select expect((select count(*) from profiles where id = '00000000-0000-0000-0000-00000000000a') = 0, 'applicant cannot see another applicant');
select expect((select count(*) from applications) = 0, 'applicant cannot list applications');
select expect((select count(*) from my_application()) = 0, 'my_application shows nothing for someone who has not applied');
rollback;

-- 6. A cannot read their own decision note, approve themselves, or make themselves an owner
begin;
select test_as('00000000-0000-0000-0000-00000000000a');
select expect((select count(*) from applications) = 0, 'applicant cannot read application row (decision note stays private)');
update applications set status = 'approved';  -- silently matches no rows because of RLS
select expect((select status from my_application()) = 'pending', 'applicant cannot approve themselves');
select expect_error($$update profiles set status = 'member' where id = auth.uid()$$, 'not allowed');
select expect_error($$update profiles set is_owner = true where id = auth.uid()$$, 'not allowed');
select expect_error($$update profiles set plan = 'free' where id = auth.uid()$$, 'not allowed');
select expect_error($$update profiles set date_of_birth = current_date where id = auth.uid()$$, '21 or older');
rollback;

-- 7. B cannot sneak in a profile with a free plan or as an owner
begin;
select test_as('00000000-0000-0000-0000-00000000000b');
select expect_error($$insert into profiles (id, first_name, last_name, date_of_birth, plan) values (auth.uid(), 'B','B','1980-01-01','free')$$, 'row-level security');
select expect_error($$insert into profiles (id, first_name, last_name, date_of_birth, is_owner) values (auth.uid(), 'B','B','1980-01-01',true)$$, 'row-level security');
select expect_error($$insert into profiles (id, first_name, last_name, date_of_birth) values ('00000000-0000-0000-0000-00000000000c', 'B','B','1980-01-01')$$, 'row-level security');
rollback;

-- 8. The owner sees applications, but changes them only through the logged dashboard functions (Phase 2)
begin;
select test_as('00000000-0000-0000-0000-0000000000ff');
select expect((select count(*) from applications) = 1, 'owner sees all applications');
update applications set status = 'approved';
update profiles set status = 'member' where id = '00000000-0000-0000-0000-00000000000a';
select expect((select status from applications limit 1) = 'pending', 'owner cannot change an application without the log');
select expect((select status from profiles where id = '00000000-0000-0000-0000-00000000000a') = 'applicant', 'owner cannot change a member without the log');
rollback;

-- 9. Signed-out visitors read nothing
begin;
select test_as(null);
select expect((select count(*) from profiles) = 0, 'signed-out sees no profiles');
select expect((select count(*) from applications) = 0, 'signed-out sees no applications');
select expect((select count(*) from settings) = 0, 'signed-out sees no settings');
rollback;

-- 10. In the SQL editor (no app user), the real owner can make someone an owner by hand
begin;
update profiles set is_owner = true where id = '00000000-0000-0000-0000-00000000000a';
select expect((select is_owner from profiles where id = '00000000-0000-0000-0000-00000000000a'), 'owner can be set by hand in the SQL editor');
rollback;

\echo 'All Phase 1 security tests passed.'
