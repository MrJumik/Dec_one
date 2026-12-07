# Local Data Persistence and Backup

December One can run with a server-side local store that keeps candidates, documents, users, vacancies, applications, settings, roles, profile preferences, and active-base choices across restarts, reloads, and re-login.

Two local drivers are supported:

| Driver | Value | Notes |
|--------|-------|-------|
| SQLite | `local-sqlite` | Zero-config default; file at `data/december-one.sqlite`. |
| PostgreSQL | `local-postgres` | Local PostgreSQL 17; same schema and payload format, imported from SQLite. |

## Runtime configuration

Set these in `.env.local` (or the deployment environment). Never commit real values.

```bash
NEXT_PUBLIC_PRESENTATION_MODE=true
NEXT_PUBLIC_DEMO_MODE=true

# Choose one: local-sqlite | local-postgres
NEXT_PUBLIC_CANDIDATE_STORAGE_DRIVER=local-postgres

# PostgreSQL driver
LOCAL_POSTGRES_URL=postgresql://localhost:5432/december_one

# Alternative: keep the public flag at local-sqlite and swap only the server
# backend with this private variable. It is equivalent to local-postgres.
LOCAL_DB_BACKEND=postgres

# Optional paths shared by both drivers
LOCAL_UPLOAD_DIR=
LOCAL_BACKUP_DIR=

# Optional SQLite-only path
LOCAL_SQLITE_PATH=
```

The `data/` directory is gitignored. Existing rows are never overwritten by seed data or startup cleanup: migrations are forward-only, entity imports are one-time upserts, and server records win over legacy browser defaults.

## What is stored where

| Data | SQLite | PostgreSQL |
|------|--------|------------|
| Candidates, stages, keywords, interactions | `candidates`, `candidate_interactions` | same tables |
| Users, vacancies, applications, fields, roles, settings | `app_entities` | same table |
| Per-user active base, table columns, profile preferences | `user_preferences` | same table |
| Base access grants | `user_base_access` | same table |
| Passwords for locally created users | `user_credentials`, salted scrypt hashes only | same table |
| Uploaded resumes and documents | `data/uploads/` | unchanged: still `data/uploads/` |

Bridge-created candidates use the same `data/uploads/` directory for `resumeFile` uploads; the stored `CandidateDocument.filePath` points to the protected `/api/local/candidate-files/<name>` endpoint.

Payloads are stored as text JSON in both drivers, so a row imported from SQLite is byte-for-byte identical in PostgreSQL.

## PostgreSQL setup (macOS/Homebrew)

```bash
brew install postgresql@17
brew services start postgresql@17
createdb december_one

npm run db:local:migrate
npm run db:local:import
```

`npm run db:local:migrate` is idempotent (`CREATE TABLE IF NOT EXISTS`). `npm run db:local:import` is one-time and refuses to run if the target tables already contain rows or if `local_import_meta` already records the import. It never deletes or overwrites existing data.

After importing, set `NEXT_PUBLIC_CANDIDATE_STORAGE_DRIVER=local-postgres` and restart the app. The original SQLite file remains in place as a fallback and as the import source.

## Backup

Stop the application, or run the backup while it is idle, then use the matching command:

```bash
npm run backup:local            # SQLite
npm run backup:local:postgres   # PostgreSQL
```

Each command writes a timestamped folder under `data/backups/` containing the database dump, uploads, and a `manifest.json`. Set `LOCAL_UPLOAD_DIR` or `LOCAL_BACKUP_DIR` to use non-default locations.

## Restore

### SQLite

1. Stop the application.
2. Copy a timestamped backup folder's SQLite file(s) into `LOCAL_SQLITE_PATH` and uploads into `LOCAL_UPLOAD_DIR`.
3. Start the application again.

### PostgreSQL

1. Stop the application.
2. Restore the dump: `pg_restore --clean --if-exists -d december_one postgres.dump`.
3. Restore `uploads/` into `LOCAL_UPLOAD_DIR`.
4. Start the application again.

Keep multiple timestamped backup folders; restoring never requires deleting existing data manually.

## Supabase mode

Supabase migrations in `supabase/migrations/` are additive and forward-only. Apply them with the Supabase CLI or SQL editor before enabling Supabase-backed storage. Do not edit or re-run older migration files against production data.
