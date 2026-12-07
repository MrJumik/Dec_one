#!/usr/bin/env node

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const { Client } = pg;
const dirname = path.dirname(fileURLToPath(import.meta.url));

const projectRoot = path.resolve(dirname, "..");
const sqlitePath = path.resolve(
  process.env.LOCAL_SQLITE_PATH || path.join(projectRoot, "data/december-one.sqlite")
);
const schemaPath = path.join(projectRoot, "scripts/local-postgres/schema.sql");
const connectionString =
  process.env.LOCAL_POSTGRES_URL || "postgresql://localhost:5432/december_one";
const importKey = "sqlite-import:v1";

const TABLES = [
  "app_entities",
  "candidates",
  "candidate_interactions",
  "user_base_access",
  "user_credentials",
  "user_preferences",
];

function fail(message) {
  console.error(`[local-postgres] ${message}`);
  process.exit(1);
}

function loadDatabase() {
  try {
    return new DatabaseSync(sqlitePath, { readOnly: true });
  } catch (error) {
    fail(`Cannot open SQLite database at ${sqlitePath}: ${error.message}`);
  }
}

async function main() {
  const sqlite = loadDatabase();
  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query(readFileSync(schemaPath, "utf8"));

    const marker = await client.query(
      "SELECT value FROM local_import_meta WHERE key = $1",
      [importKey]
    );
    if (marker.rowCount > 0) {
      console.log(
        `[local-postgres] Import ${importKey} already completed at ${marker.rows[0].value}; nothing to do.`
      );
      return;
    }

    const occupied = [];
    for (const table of TABLES) {
      const { rows } = await client.query(`SELECT COUNT(*)::int AS count FROM ${table}`);
      if (rows[0].count > 0) occupied.push(`${table}=${rows[0].count}`);
    }
    if (occupied.length > 0) {
      fail(
        `Target database already contains data (${occupied.join(", ")}). ` +
          "Refusing to overwrite. Use a fresh database or clear it manually."
      );
    }

    await client.query("BEGIN");

    for (const table of TABLES) {
      const rows = sqlite.prepare(`SELECT * FROM ${table}`).all();
      if (rows.length === 0) continue;

      const columns = Object.keys(rows[0]);
      const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
      const columnList = columns.join(", ");
      const statement = `INSERT INTO ${table} (${columnList}) VALUES (${placeholders})`;

      for (const row of rows) {
        await client.query(statement, columns.map((column) => row[column] ?? null));
      }
      console.log(`[local-postgres] imported ${rows.length} row(s) into ${table}`);
    }

    await client.query(
      `INSERT INTO local_import_meta (key, value, updated_at) VALUES ($1, $2, $3)`,
      [importKey, new Date().toISOString(), new Date().toISOString()]
    );

    await client.query("COMMIT");
    console.log("[local-postgres] import completed successfully");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    fail(`Import failed: ${error.message}`);
  } finally {
    await client.end();
    sqlite.close();
  }
}

main().catch((error) => fail(error.message));
