import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const root = process.cwd();
const databasePath = process.env.LOCAL_SQLITE_PATH ?? path.join(root, "data", "december-one.sqlite");
const uploadsPath = process.env.LOCAL_UPLOAD_DIR ?? path.join(root, "data", "uploads");
const backupRoot = process.env.LOCAL_BACKUP_DIR ?? path.join(root, "data", "backups");

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const destination = path.join(backupRoot, stamp);
mkdirSync(destination, { recursive: true });

if (!existsSync(databasePath)) {
  throw new Error(`Local SQLite database not found: ${databasePath}`);
}

// Checkpoint WAL into the main file first; copying the side files as well keeps
// the backup consistent even if the app writes immediately after this step.
const database = new DatabaseSync(databasePath);
database.exec("PRAGMA wal_checkpoint(TRUNCATE)");
database.close();

for (const suffix of ["", "-wal", "-shm"]) {
  const source = `${databasePath}${suffix}`;
  if (existsSync(source)) cpSync(source, path.join(destination, path.basename(source)));
}

if (existsSync(uploadsPath)) {
  cpSync(uploadsPath, path.join(destination, "uploads"), { recursive: true });
}

writeFileSync(
  path.join(destination, "manifest.json"),
  `${JSON.stringify(
    {
      createdAt: new Date().toISOString(),
      databasePath: path.relative(root, databasePath),
      uploadsPath: existsSync(uploadsPath) ? path.relative(root, uploadsPath) : null,
      note: "Copy the whole timestamped folder back and set LOCAL_SQLITE_PATH/LOCAL_UPLOAD_DIR to restore.",
    },
    null,
    2
  )}\n`
);

console.log(`Local data backup created: ${path.relative(root, destination)}`);
