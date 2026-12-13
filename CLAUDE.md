# Rally — build instructions for Claude Code

Rally is a private members' club app. Vetted members host and join small in-person gatherings
(lounge evenings, padel, dinners, classic cars, gallery openings, business breakfasts).
Tagline: "Good company, on the calendar." Marketed to men, open to everyone who passes review.

The owner is not a developer. Explain what you are doing in plain language, work in small phases,
and stop after each phase so they can test it on their phone.

## Source of truth

- `prototypes/member-app.html` — clickable prototype of the member app. Match its screens, flows, wording and look.
- `prototypes/owners-dashboard.html` — clickable prototype of the owners' admin dashboard.
- `supabase/schema.sql` — database tables and row-level security. Extend it; never weaken the security rules.
- This file — features, rules and decisions. If the prototype and this file disagree, this file wins.

## Tech stack

- **Mobile app:** Expo (React Native) + TypeScript + Expo Router. One codebase for iOS and Android.
- **Back end:** Supabase (Postgres, Auth, Realtime, Storage, Edge Functions).
- **Subscriptions:** RevenueCat wrapping Apple In-App Purchase and Google Play Billing.
- **Push notifications:** Expo Notifications.
- **Builds and store submission:** EAS Build and EAS Submit.
- **Owners' dashboard:** Next.js web app on the same Supabase project, owners only.
- Secrets live in environment variables (`.env`, never committed). Never put the Supabase service-role key in the mobile app.

## Brand

- Colors: background `#120D0B`, panel `#1C1512`, line `#3A2C25`, text `#F2EBDD`, soft text `#B3A591`,
  muted `#7F7366`, gold accent `#C9A04E`, wine `#4A1519`, error `#E58E7A`.
- Fonts: Cormorant Garamond (headings, 500), Inter (body 400/500/600). Load with expo-font.
- Gold buttons with dark text, uppercase, letter-spaced. Ghost buttons with a 1px border. Square corners.
- No cigar, cigarette or tobacco references anywhere: app, store listing, screenshots (App Store guideline 1.4.3).
- No gendered exclusion in the product. Copy says "A private club for those who would rather show up."

## Roles

- **Applicant:** signed in, application not yet approved. Sees only the application status screen.
- **Member:** approved and has an active subscription or an owner-granted free membership.
- **Owner:** full access to the owners' dashboard. Owners are set by hand in the database, never from the app.

## Member app features (in build order)

### Phase 1 — Accounts and applications
- Welcome screen: Apply for membership, I have an invite code, Sign in (top right and link below).
- Sign in: Sign in with Apple, and email magic link. No passwords.
- Application, 4 steps: (1) first name, last name, role and company, city, date of birth, LinkedIn,
  Instagram (optional), who invited you; (2) interests, pick at least two; (3) "Why Rally" note;
  (4) review, accept club rules AND Terms of Service + Privacy Policy (two separate switches, both required).
- **Must be 21 or older**, computed from date of birth. Under 21 cannot submit.
- "We will be in touch" status screen until an owner decides.

### Phase 2 — Owners' dashboard (web)
- Overview, Applications queue (approve / waitlist / decline with a note), Members (warn, suspend 30 days, remove, restore),
  Safety reports, Gatherings (hide/restore), Revenue, Activity log of every owner action with who and when, Settings (prices).
- Same review standard for every applicant; the checklist is LinkedIn checked, 21+, referred by a member, lives in a Rally city.
- Approving sends an email with a link to join. Declining sends a polite note with no reason.

### Phase 3 — Membership and profile
- After approval: plan screen (monthly / annual, prices from the `settings` table), then profile setup.
- Profile: up to 5 photos (first is main, "Make main", remove; at least 1 required), "open to" interests, one-line bio.
- Edit profile, View my profile (as others see it), Settings with privacy toggles: hide me from members at my company,
  show my industry on events.

### Phase 4 — Gatherings
- City picker (Milan live; other cities show "not open yet" with notify-me).
- Events list with type filters, event detail (place, when, seats, entry rule, attendees, add to calendar, open map).
- Request a seat (host approves) or take a seat (open events). Full events: join waitlist; when a seat frees up the first
  person on the waitlist gets it automatically and is notified.
- Cancel own seat with the 24-hour rule notice. Track no-shows.
- Host a gathering: title, optional photo, type, when, seats, place, approve-each or open. Hosts edit (seats never below
  taken) or cancel (everyone notified). Host request screen: approve / decline, guest list.
- Every gathering page says "Organized by the host, not by Rally." Rally never sells tickets or runs events itself.

### Phase 5 — Messages
- Direct messages and one group chat per gathering (members with a seat + host). Realtime.
- Tapping a name or photo in any chat opens that member's profile.

### Phase 6 — Safety (required for App Store approval)
- Block from profile or chat menu: blocked users disappear from lists, events, messages, both ways. Unblock in Settings.
- Report a member, a message thread, a gathering, or a general problem, with reasons. Owners must review within 24 hours.
- Delete account in Settings, with confirmation. Deletes profile, photos, messages; tells them to cancel the store subscription.
- Safety and reporting page, Terms and privacy page, support email shown in Settings.
- Basic text filter for messages and bios (objectionable words), per App Store guideline 1.2.

### Phase 7 — Notifications and feedback
- Notifications screen with unread count on a bell; permission prompt after profile setup; push via Expo.
- Notify for: seat approved, new request (hosts), waitlist seat opened, gathering changed or cancelled, new message.
- "How was it?" the day after a gathering: did you go, would you sit with this group again, optional note,
  "something made me uncomfortable" which opens a report. Only owners see answers.

### Phase 8 — Subscriptions
- RevenueCat with an "annual" and "monthly" product in App Store Connect and Google Play.
- Membership entitlement unlocks requesting seats, hosting and messaging.
- Owners can grant free memberships (time-limited) for ad models and photographers; track them separately from paying members.

## Not in scope yet
- Member invite codes (later). The owner will decide the rules.

## Rules for the code
- Row-level security on every table. Test that a member cannot read another member's private data, blocked users,
  applications, reports or other people's messages.
- Store dates in UTC. Show local times in the app.
- Never log personal data. Never put personal data in URLs.
- Accessibility: 44pt tap targets, labels on icon buttons, readable contrast.
- After each phase: run type checks and tests, then tell the owner exactly how to try it on their phone with Expo Go.

## What only the owner can do
- Create accounts (Apple Developer, Google Play, Supabase, Expo, RevenueCat) and enter payment details.
- Put the keys in `.env` (Claude Code explains which ones).
- Test on a real phone, and submit to the stores.
- Have a developer review security and payments before launch, and a lawyer write the real Terms and Privacy Policy.
