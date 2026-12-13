# Phase 1: try it on your phone

Phase 1 is: the welcome screen, signing in (email link, and Sign in with Apple), the 4-step application
with the 21+ rule, and the "We will be in touch" screen.

You do steps A–D once. It takes about 20 minutes.

---

## A. Install Node.js on your computer (once)

1. Go to **nodejs.org** and download the **LTS** version. Install it like any other program.
2. Install the **Expo Go** app on your iPhone from the App Store.

## B. Set up Supabase (the database)

1. Go to **supabase.com** → **New project**.
   - Name: `Rally`
   - Database password: click *Generate*, then save it in your password manager.
   - Region: **Central EU (Frankfurt)**. It's closest to Milan and keeps data in the EU.
2. When the project is ready, open **SQL Editor** (left menu) → **New query**.
   - Open the file `supabase/schema.sql` from this folder, copy **all** of it, paste it in, press **Run**.
     You should see "Success. No rows returned".
   - New query again. Copy all of `supabase/migrations/0001_phase1_applications.sql`, paste, **Run**.
3. Open **Authentication** → **URL Configuration** → **Redirect URLs** → **Add URL**, and add these two:
   - `exp://**`
   - `rally://**`

   (This lets the email link open the app on your phone.)
4. Open **Project Settings** → **API Keys** (or the green **Connect** button at the top). You need two values:
   - the **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - the **anon / publishable** key (a long code). This one is safe to put in the app.

   ⚠️ Do **not** use the `service_role` / `secret` key. Never paste any key into a chat.

## C. Put the keys in the app

1. In this folder, open the `mobile` folder.
2. Make a copy of the file `.env.example` and name the copy `.env`.
   On a Mac, files starting with a dot are hidden: press **Cmd + Shift + .** in Finder to see them.
3. Open `.env` in TextEdit and replace the two example values with yours. Save.

## D. Start the app

1. Open **Terminal** (Mac) and type `cd ` (with a space). Drag the `mobile` folder into the window, then press Enter.
2. Type these one at a time, pressing Enter after each:
   ```
   npm install
   npx expo start
   ```
3. A QR code appears. Open your iPhone **Camera**, point it at the QR code, and tap the banner. Rally opens in Expo Go.
   - Your phone and computer must be on the **same Wi-Fi**. If it won't connect, press Ctrl+C,
     then run `npx expo start --tunnel` instead.
4. To stop the app on your computer, press **Ctrl + C** in Terminal.

---

## What to test

1. **Welcome screen**: dark background, gold "Apply for membership", "I have an invite code", and Sign in at the top right and bottom.
2. **The 21+ rule**: tap Apply. Enter a date of birth that makes you 20 (for example, a year after 2005).
   A red line says *"Rally members must be 21 or older"* and **Continue** stays greyed out.
   Fix it to your real date.
3. **Fill in all 4 steps**. On step 4 the two switches are separate, and you must turn on both to send.
4. Tap **Submit application** → *"Confirm your email"* → enter your email → **Email me a sign-in link**.
5. **Open the email on your iPhone** (not on the computer) and tap the link. Expo Go opens and shows
   **"We will be in touch"**.
6. **Close Expo Go completely and open it again.** You should still be on "We will be in touch".
7. In Supabase → **Table Editor**, open `profiles` and `applications`. Your application is there.
8. **Pretend an owner approved you** (Phase 2 builds the real buttons for this). In the **SQL Editor**, run
   this, using your own email:
   ```sql
   update profiles set status = 'member'
   where id = (select id from auth.users where email = 'YOUR-EMAIL-HERE');
   ```
   Then on the phone, **pull down** on "We will be in touch". It changes to **"You're in"**.
9. **Make yourself an owner** (you'll need this for the dashboard in Phase 2):
   ```sql
   update profiles set is_owner = true
   where id = (select id from auth.users where email = 'YOUR-EMAIL-HERE');
   ```
10. Tap **Sign out**, then sign in again with **Sign in** → email link.

## Good to know

- **Email limit:** Supabase's built-in email sends only a few emails per hour. That's fine for testing.
  If a link doesn't arrive, wait a bit. Before launch we connect a proper email service, which Phase 2 needs anyway
  for approval emails.
- **Sign in with Apple** shows on iPhone, but it only works once Apple is switched on in Supabase
  (Authentication → Providers → Apple). We finish that when you have the Apple Developer account. Until then,
  use the email link. If you tap the Apple button now, you'll see a polite "use the email link" message.
- **Invite codes** show "coming soon". You said you'd decide those rules later.
- **Terms and privacy** shows the plain-language summary from the prototype. A lawyer must write the real text before launch.

If something looks wrong, take a screenshot or copy the red error text from Terminal, and paste it to Claude Code.
