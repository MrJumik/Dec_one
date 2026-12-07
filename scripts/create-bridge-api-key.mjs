import { createHash, randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";

import pg from "pg";

const SCOPES = ["departments:read", "vacancies:read", "candidates:create"];

function readEnvValue() {
  const source = fs.readFileSync(".env.local", "utf8");
  const match = source.match(/^LOCAL_POSTGRES_URL=(.*)$/m);
  if (!match) throw new Error("LOCAL_POSTGRES_URL is missing in .env.local");
  return match[1].trim().replace(/^['"]|['"]$/g, "");
}

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = "true";
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const scopesArg = args.scopes ?? SCOPES.join(",");
  const scopes = [...new Set(scopesArg.split(",").map((scope) => scope.trim()))];
  const invalid = scopes.filter((scope) => !SCOPES.includes(scope));
  if (invalid.length > 0) throw new Error(`Unknown scopes: ${invalid.join(", ")}`);

  const client = new pg.Client({ connectionString: readEnvValue() });
  await client.connect();

  try {
    let userId = args["user-id"];
    if (userId) {
      const user = await client.query(
        "SELECT entity_id FROM app_entities WHERE kind = 'users' AND entity_id = $1",
        [userId]
      );
      if (user.rowCount === 0) {
        throw new Error(`User ${userId} was not found in app_entities/users.`);
      }
    } else {
      // Convenience path: bind the key to the first active admin/super admin.
      const users = await client.query(
        "SELECT entity_id, payload FROM app_entities WHERE kind = 'users'"
      );
      const admin = users.rows.find((row) => {
        let payload = row.payload;
        if (typeof payload === "string") {
          try {
            payload = JSON.parse(payload);
          } catch {
            return false;
          }
        }
        const role = payload?.role;
        const status = payload?.status;
        return (role === "admin" || role === "super_admin") && status !== "inactive";
      });
      if (!admin) {
        throw new Error("No active admin found. Pass --user-id <id> explicitly.");
      }
      userId = admin.entity_id;
      console.log(`Using admin: ${admin.entity_id}`);
    }

    const rawKey = `d1b_${randomBytes(32).toString("base64url")}`;
    const id = randomUUID();
    const now = new Date().toISOString();
    const keyHash = createHash("sha256").update(rawKey, "utf8").digest("hex");

    await client.query(
      `INSERT INTO bridge_api_keys (
         id, name, key_prefix, key_hash, user_id, scopes, status,
         created_at, created_by, expires_at
       ) VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8, $9)`,
      [
        id,
        args.name ?? "",
        rawKey.slice(0, 12),
        keyHash,
        userId,
        JSON.stringify(scopes),
        now,
        args["created-by"] ?? "script",
        args["expires-at"] ?? null,
      ]
    );

    console.log("Bridge API key created. Copy it now; it will not be shown again.");
    console.log(`key: ${rawKey}`);
    console.log(`id: ${id}`);
    console.log(`user: ${userId}`);
    console.log(`scopes: ${scopes.join(", ")}`);
    console.log('Next: paste the key into DEC ONE Bridge → Options → "Bridge API key" → "Save & connect".');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
