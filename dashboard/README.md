# Rally owners' dashboard

A private website for Rally owners. It runs on your own computer for now: double-click `start-dashboard.bat`
(Windows) and open http://localhost:3000. See `../docs/PHASE-2-TRY-IT.md`.

It uses the same Supabase project as the app, and only the public anon key. Every owner action goes through
a database function that checks you are an owner and writes the Activity log.

Developers: `npm run dev`, `npm run build`, `npx tsc --noEmit`, `npx eslint src`.
