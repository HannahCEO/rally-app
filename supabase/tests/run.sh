#!/usr/bin/env bash
# Builds a throwaway database, loads schema.sql + every migration, then runs the security tests.
# Usage: PGHOST=... PGPORT=... PGUSER=postgres ./supabase/tests/run.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
db=rally_test
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $db" -c "create database $db"
psql -q -v ON_ERROR_STOP=1 -d $db -f "$here/supabase_stub.sql"
psql -q -v ON_ERROR_STOP=1 -d $db -f "$here/../schema.sql"
for f in "$here"/../migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d $db -f "$f"; done
for t in "$here"/phase*_test.sql; do psql -qtA -v ON_ERROR_STOP=1 -d $db -f "$t" -o /dev/null 2>&1 | sed -E "s/^psql:[^ ]+ NOTICE: +//"; done
