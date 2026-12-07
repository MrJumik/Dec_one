import { parseXRayHistoryItem } from "@/features/xray/utils/history-schema";
import type { XRayHistoryItem } from "@/features/xray/types/xray.types";
import { getPostgresPool } from "@/lib/local-db/postgres";

interface XRayHistoryRow {
  id: string;
  user_id: string;
  name: string;
  skills: string;
  mandatory_skills: string;
  optional_skills: string;
  exact_mandatory: boolean;
  exact_optional: boolean;
  locations: string;
  sources: string;
  mode: string;
  exclude_keywords: string;
  created_at: string;
  updated_at: string;
}

function parseStringArray(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function rowToHistoryItem(row: XRayHistoryRow): XRayHistoryItem | null {
  return parseXRayHistoryItem({
    id: row.id,
    name: row.name,
    skills: parseStringArray(row.skills),
    mandatorySkills: parseStringArray(row.mandatory_skills),
    optionalSkills: parseStringArray(row.optional_skills),
    exactMandatorySkills: row.exact_mandatory,
    exactOptionalSkills: row.exact_optional,
    locations: parseStringArray(row.locations),
    sources: parseStringArray(row.sources),
    mode: row.mode,
    excludeKeywords: parseStringArray(row.exclude_keywords),
    createdAt: row.created_at,
  });
}

const HISTORY_COLUMNS = `id, user_id, name, skills, mandatory_skills,
  optional_skills, exact_mandatory, exact_optional, locations, sources,
  mode, exclude_keywords, created_at, updated_at`;

export async function listXRayHistory(
  userId: string
): Promise<XRayHistoryItem[]> {
  const result = await getPostgresPool().query<XRayHistoryRow>(
    `SELECT ${HISTORY_COLUMNS}
       FROM xray_search_history
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 10`,
    [userId]
  );

  return result.rows
    .map(rowToHistoryItem)
    .filter((item): item is XRayHistoryItem => Boolean(item));
}

export async function saveXRayHistoryItem(
  userId: string,
  item: XRayHistoryItem
): Promise<XRayHistoryItem> {
  const now = new Date().toISOString();
  await getPostgresPool().query(
    `INSERT INTO xray_search_history (
       id, user_id, name, skills, mandatory_skills, optional_skills,
       exact_mandatory, exact_optional, locations, sources, mode,
       exclude_keywords, created_at, updated_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       skills = EXCLUDED.skills,
       mandatory_skills = EXCLUDED.mandatory_skills,
       optional_skills = EXCLUDED.optional_skills,
       exact_mandatory = EXCLUDED.exact_mandatory,
       exact_optional = EXCLUDED.exact_optional,
       locations = EXCLUDED.locations,
       sources = EXCLUDED.sources,
       mode = EXCLUDED.mode,
       exclude_keywords = EXCLUDED.exclude_keywords,
       updated_at = EXCLUDED.updated_at
     WHERE xray_search_history.user_id = EXCLUDED.user_id`,
    [
      item.id,
      userId,
      item.name,
      JSON.stringify(item.skills),
      JSON.stringify(item.mandatorySkills),
      JSON.stringify(item.optionalSkills),
      item.exactMandatorySkills,
      item.exactOptionalSkills,
      JSON.stringify(item.locations),
      JSON.stringify(item.sources),
      item.mode,
      JSON.stringify(item.excludeKeywords),
      item.createdAt || now,
      now,
    ]
  );

  return item;
}

export async function deleteXRayHistoryItem(
  userId: string,
  id: string
): Promise<boolean> {
  const result = await getPostgresPool().query(
    `DELETE FROM xray_search_history WHERE user_id = $1 AND id = $2`,
    [userId, id]
  );
  return (result.rowCount ?? 0) > 0;
}
