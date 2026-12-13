# Phase 2: try the owners' dashboard

The dashboard is a private website for owners. For now it runs on **your own computer**, and you open it in your
web browser. (Later we can put it online so other owners can use it from anywhere.)

You need: Phase 1 working, and **your own account set as an owner** (Phase 1 guide, step 9).

---

## A. Update the database (in Supabase)

1. Supabase → **SQL Editor** → **New query**.
2. Open `supabase/migrations/0002_phase2_owners.sql` from this folder in Notepad. Select all, copy, paste, **Run**.
   - If it warns about **destructive operations**, that's expected: it replaces one security rule with a stricter one.
     Click to run it anyway.
   - You should see "Success. No rows returned."
3. **Authentication** → **URL Configuration** → **Redirect URLs** → **Add URL**:
   ```
   http://localhost:3000/**
   ```
   Click **Save URLs**. (This lets the sign-in email open the dashboard.)

## B. Put the keys in the dashboard folder

The dashboard uses the **same two values** as your app's `.env` file.

1. Open the `dashboard` folder.
2. Open `.env.example` in Notepad.
3. Replace the example URL and key on the first two value lines with yours (copy them from `mobile\.env`).
   Leave the other lines as they are.
4. **File → Save As** → set **Save as type** to **All files (\*.\*)** → name it `.env.local` → **Save**.

## C. Start it

1. Get the latest files from GitHub (green **Code** button → **Download ZIP**) and unzip them, or use the zip Claude sent.
2. Open the `dashboard` folder and **double-click `start-dashboard.bat`**.
   - If Windows says "Windows protected your PC": **More info** → **Run anyway**.
   - The first time, it installs and builds for a few minutes. Leave the black window open.
3. Your browser opens **http://localhost:3000**. If it doesn't, type that address into your browser.
4. Sign in with **your email and password** (set it once, see "Your owner password" below).
   Or use **Email me a sign-in link**, but Supabase's free email only sends a few emails per hour.

## Your owner password (once)

In Supabase → **SQL Editor** → **New query**, paste this. Put your own email, and a strong password you'll remember,
between the quotes. Then **Run**:
```sql
update auth.users
set encrypted_password = extensions.crypt('YOUR-NEW-PASSWORD', extensions.gen_salt('bf'))
where lower(email) = lower('YOUR-EMAIL-HERE');
```
It should say "Success. 1 rows affected." Then delete that query from the SQL Editor's list, so your password isn't left there.
Never paste your password into a chat. To change it later, run the same thing again with a new password.

## What to test

1. **Overview**: numbers for members, applications waiting and reports, plus "Needs attention" and "Recent activity".
2. **Applications**: apply in the phone app with a second email address (or ask a friend), then:
   - **Approve stays greyed out** until you tick "LinkedIn checked" and "Referred by a member".
   - Approve them. A message confirms it. On the phone, pull down on "We will be in touch": it changes to "You're in".
   - Try **Waitlist** and **Decline** too, then **Move back to pending**. The phone screen changes each time.
3. **Members**: pick an Action → **Apply**. Warn, suspend for 30 days, restore, remove. You can't do any of this to yourself.
4. **Activity log**: every decision above is listed with your name, the time and your note.
5. **Settings**: change the monthly price → **Save**. It shows in the Activity log.
6. **Safety reports** and **Gatherings** stay empty until members can report and host (Phases 4 and 6).
7. Click **Sign out**. Going to http://localhost:3000 again asks you to sign in.

## Emails to applicants (optional, can wait)

When you approve or decline, the dashboard emails the applicant, but only once an email service is connected.
Until then, it tells you to write to them yourself and shows their address.

To connect it later:
1. Create a free account at **resend.com**. Add and verify the domain you'll send from (for example rallyclub.com).
   This needs a few records added where you bought your domain. Resend shows you exactly which.
2. In Resend, create an **API key**.
3. In `dashboard\.env.local`, fill in `RESEND_API_KEY=` with that key, `EMAIL_FROM=Rally <hello@your-domain>`,
   and `SUPPORT_EMAIL=` with your support address. Save, close the black window, and double-click `start-dashboard.bat` again.

Never paste the Resend key into a chat.

## Adding another owner

They apply in the app first. Then, in Supabase → SQL Editor, run this with their email:
```sql
update profiles set is_owner = true
where id = (select id from auth.users where email = 'THEIR-EMAIL-HERE');
```
Owners can never be made from the app or the dashboard.
