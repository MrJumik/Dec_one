#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const connectionString =
  process.env.LOCAL_POSTGRES_URL || "postgresql://localhost:5432/december_one";
const uploadsPath = process.env.LOCAL_UPLOAD_DIR ?? path.join(root, "data", "uploads");
const backupRoot = process.env.LOCAL_BACKUP_DIR ?? path.join(root, "data", "backups");
const pgDump =
  process.env.PG_DUMP_BIN ||
  (existsSync("/opt/homebrew/opt/postgresql@17/bin/pg_dump")
    ? "/opt/homebrew/opt/postgresql@17/bin/pg_dump"
    : "pg_dump");

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const destination = path.join(backupRoot, stamp);
mkdirSync(destination, { recursive: true });

execFileSync(pgDump, ["--format=custom", "--file", path.join(destination, "postgres.dump"), connectionString], {
  stdio: "inherit",
});

if (existsSync(uploadsPath)) {
  cpSync(uploadsPath, path.join(destination, "uploads"), { recursive: true });
}

writeFileSync(
  path.join(destination, "manifest.json"),
  `${JSON.stringify(
    {
      createdAt: new Date().toISOString(),
      database: "local PostgreSQL",
      uploadsPath: existsSync(uploadsPath) ? path.relative(root, uploadsPath) : null,
      note: "Restore with pg_restore --clean --if-exists -d <database> postgres.dump, then restore uploads.",
    },
    null,
    2
  )}\n`
);

console.log(`Local PostgreSQL backup created: ${path.relative(root, destination)}`);
