import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const globalForLocalDb = globalThis as unknown as {
  __decemberOneLocalDb?: DatabaseSync;
};

function getDatabasePath(): string {
  return (
    process.env.LOCAL_SQLITE_PATH ??
    path.join(process.cwd(), "data", "december-one.sqlite")
  );
}

export function getLocalDatabase(): DatabaseSync {
  if (globalForLocalDb.__decemberOneLocalDb) {
    return globalForLocalDb.__decemberOneLocalDb;
  }

  const databasePath = getDatabasePath();
  mkdirSync(path.dirname(databasePath), { recursive: true });

  const database = new DatabaseSync(databasePath);
  database.exec("PRAGMA journal_mode = WAL");
  database.exec("PRAGMA foreign_keys = ON");
  database.exec("PRAGMA busy_timeout = 5000");
  database.exec(`
    CREATE TABLE IF NOT EXISTS candidates (
      id TEXT PRIMARY KEY,
      base TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      full_name TEXT NOT NULL DEFAULT '',
      stage TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_local_candidates_base
      ON candidates(base);
    CREATE INDEX IF NOT EXISTS idx_local_candidates_phone
      ON candidates(phone);
    CREATE INDEX IF NOT EXISTS idx_local_candidates_created
      ON candidates(created_at DESC);

    CREATE TABLE IF NOT EXISTS candidate_interactions (
      id TEXT PRIMARY KEY,
      candidate_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      payload TEXT NOT NULL,
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_local_interactions_candidate
      ON candidate_interactions(candidate_id);

    CREATE TABLE IF NOT EXISTS user_base_access (
      user_id TEXT PRIMARY KEY,
      allowed_base_ids TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_credentials (
      user_id TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_entities (
      kind TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (kind, entity_id)
    );
    CREATE INDEX IF NOT EXISTS idx_local_app_entities_kind
      ON app_entities(kind);

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT NOT NULL,
      preference_key TEXT NOT NULL,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, preference_key)
    );
    CREATE INDEX IF NOT EXISTS idx_local_user_preferences_user
      ON user_preferences(user_id);
  `);

  globalForLocalDb.__decemberOneLocalDb = database;
  return database;
}
