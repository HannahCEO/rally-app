# Rally

- `CLAUDE.md`: the full spec (features, rules, brand).
- `prototypes/`: clickable HTML prototypes.
- `mobile/`: the iPhone and Android app (Expo).
- `supabase/schema.sql` + `supabase/migrations/`: the database. Run schema.sql first, then each migration in order.
- `supabase/tests/run.sh`: automatic security tests for the database rules.
- `docs/PHASE-1-TRY-IT.md`: how to try the current phase on your phone.

Checks: in `mobile/`, run `npm run typecheck` and `npm test`.
