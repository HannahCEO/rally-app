# Rally

- `CLAUDE.md`: the full spec (features, rules, brand).
- `prototypes/`: clickable HTML prototypes.
- `mobile/`: the iPhone and Android app (Expo).
- `dashboard/`: the owners' dashboard website (Next.js). Double-click `start-dashboard.bat` on Windows.
- `supabase/schema.sql` + `supabase/migrations/`: the database. Run schema.sql first, then each migration in order.
- `supabase/tests/run.sh`: automatic security tests for the database rules.
- `docs/PHASE-1-TRY-IT.md`, `docs/PHASE-2-TRY-IT.md`: how to try each phase.

Checks: in `mobile/`, run `npm run typecheck` and `npm test`. In `dashboard/`, run `npx tsc --noEmit` and `npx eslint src`.
Database security tests: `supabase/tests/run.sh` (needs a local Postgres).
