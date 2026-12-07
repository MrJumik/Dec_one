#!/usr/bin/env node

import { createHash } from "node:crypto";
import pg from "pg";

const connectionString =
  process.env.LOCAL_POSTGRES_URL || "postgresql://localhost:5432/december_one";
const client = new pg.Client({ connectionString });

const RENAMES = [
  ["rd_business_units", "dec_1"],
  ["mass_hiring", "mass"],
];

const TEXT_TARGETS = [
  ["candidates", "base"],
  ["candidates", "payload"],
  ["candidate_interactions", "payload"],
  ["app_entities", "payload"],
  ["user_base_access", "allowed_base_ids"],
  ["user_preferences", "payload"],
  ["analytics_events", "from_base"],
  ["analytics_events", "to_base"],
  ["candidate_analytics", "base"],
];

const JSONB_TARGETS = [
  ["analytics_events", "metadata"],
  ["access_audit_events", "metadata"],
];

function checksum(values) {
  return createHash("sha256")
    .update(values.map((value) => String(value ?? "")).join("\u0000"))
    .digest("hex");
}

async function snapshot() {
  const result = {};
  for (const [table, column] of TEXT_TARGETS) {
    const rows = await client.query(
      `SELECT ${column} AS value FROM ${table} ORDER BY ${column}`
    );
    const key = `${table}.${column}`;
    result[key] = {
      count: rows.rowCount,
      checksum: checksum(rows.rows.map((row) => row.value)),
    };
  }
  for (const [table, column] of JSONB_TARGETS) {
    const rows = await client.query(
      `SELECT ${column}::text AS value FROM ${table} ORDER BY ${column}::text`
    );
    const key = `${table}.${column}`;
    result[key] = {
      count: rows.rowCount,
      checksum: checksum(rows.rows.map((row) => row.value)),
    };
  }
  return result;
}

function diff(before, after) {
  const changed = [];
  for (const key of Object.keys(before)) {
    if (
      before[key].count !== after[key].count ||
      before[key].checksum !== after[key].checksum
    ) {
      changed.push(key);
    }
  }
  return changed;
}

async function run() {
  await client.connect();
  const before = await snapshot();
  console.log("Before:", JSON.stringify(before, null, 2));

  await client.query("BEGIN");
  try {
    for (const [table, column] of TEXT_TARGETS) {
      for (const [from, to] of RENAMES) {
        await client.query(
          `UPDATE ${table}
              SET ${column} = replace(${column}, $1, $2)
            WHERE ${column} LIKE '%' || $1 || '%'`,
          [`"${from}"`, `"${to}"`]
        );
      }
    }

    // Plain base columns store the slug without JSON quotes.
    for (const [table, column] of [
      ["candidates", "base"],
      ["analytics_events", "from_base"],
      ["analytics_events", "to_base"],
      ["candidate_analytics", "base"],
    ]) {
      for (const [from, to] of RENAMES) {
        await client.query(
          `UPDATE ${table}
              SET ${column} = $2
            WHERE ${column} = $1`,
          [from, to]
        );
      }
    }

    for (const [table, column] of JSONB_TARGETS) {
      for (const [from, to] of RENAMES) {
        await client.query(
          `UPDATE ${table}
              SET ${column} = replace(${column}::text, $1, $2)::jsonb
            WHERE ${column}::text LIKE '%' || $1 || '%'`,
          [`"${from}"`, `"${to}"`]
        );
      }
    }

    // Bridge group labels mirror the candidate bases. Existing rows are not
    // removed or recreated; only their display labels are aligned.
    await client.query(
      `UPDATE app_entities
          SET payload = jsonb_set(
                jsonb_set(payload::jsonb, '{name}', '"Dec 1"'),
                '{description}',
                '"Group unit for BU, RnD and Eng hiring."'
              )::text,
              updated_at = $1
        WHERE kind = 'departments' AND entity_id = 'dec'`,
      [new Date().toISOString()]
    );
    await client.query(
      `UPDATE app_entities
          SET payload = jsonb_set(
                jsonb_set(payload::jsonb, '{name}', '"Mass"'),
                '{description}',
                '"Group unit for mass hiring."'
              )::text,
              updated_at = $1
        WHERE kind = 'departments' AND entity_id = 'prod'`,
      [new Date().toISOString()]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }

  const after = await snapshot();
  console.log("After:", JSON.stringify(after, null, 2));
  console.log("Changed columns:", diff(before, after).join(", ") || "none");
}

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
