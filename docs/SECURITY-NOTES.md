# Security notes to handle in later phases

Found while reading `supabase/schema.sql`. Each will be fixed in the phase that first uses the table.

- **Phase 3 (profiles):** the "members see members" rule lets any member read every column of other members'
  profiles, including date of birth, LinkedIn, push token, no-show count and plan. Add a members-only view
  with safe columns (name, age, title, industry if shown, photos, bio, interests), and hide people at the
  same company when "hide me from members at my company" is on.
- **Phase 4 (seats):** "cancel own seat" lets a member change their own seat to any status, including
  "confirmed". Seat changes must go through server functions, and members may only cancel.
- **Phase 4 (gatherings):** "hosts edit own" lets a host change any column (for example the host, or the status to hidden).
  Restrict this with a function or a trigger.
- **Phase 7 (feedback):** only people who had a seat at that gathering should be able to leave feedback.

Already fixed in Phase 1 (`migrations/0001`): applicants could read the owners' private decision note;
new profiles could be created with a plan or free membership already set; the first owner could not be set by hand.

Fixed in Phase 2 (`migrations/0002`): every owner action now runs in a database function that checks the caller is an owner
and writes `owner_log` in the same step; owners can no longer write the log directly.
Owners can no longer change applications, profiles, gatherings, reports or settings directly: only through those logged functions.
