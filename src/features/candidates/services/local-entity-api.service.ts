import type { LocalEntityKind } from "@/lib/local-db/entity-kinds";

async function readError(response: Response, fallback: string): Promise<Error> {
  try {
    const body = (await response.json()) as { message?: string };
    return new Error(body.message ?? fallback);
  } catch {
    return new Error(fallback);
  }
}

export const localEntityApi = {
  async list<T>(kind: LocalEntityKind): Promise<T[]> {
    const response = await fetch(`/api/local/entities?kind=${encodeURIComponent(kind)}`, {
      cache: "no-store",
    });
    if (!response.ok) throw await readError(response, "Не вдалося завантажити дані.");

    const body = (await response.json()) as { items?: T[] };
    return body.items ?? [];
  },

  async save<T>(
    kind: LocalEntityKind,
    items: readonly T[],
    options: { import?: boolean } = {}
  ): Promise<{ inserted: number; updated: number }> {
    const response = await fetch("/api/local/entities", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, items, import: options.import === true }),
    });
    if (!response.ok) throw await readError(response, "Не вдалося зберегти дані.");

    const body = (await response.json()) as { inserted?: number; updated?: number };
    return { inserted: body.inserted ?? 0, updated: body.updated ?? 0 };
  },

  async clear(kind: LocalEntityKind): Promise<number> {
    const response = await fetch(`/api/local/entities?kind=${encodeURIComponent(kind)}`, {
      method: "DELETE",
      cache: "no-store",
    });
    if (!response.ok) throw await readError(response, "Не вдалося очистити дані.");

    const body = (await response.json()) as { deleted?: number };
    return body.deleted ?? 0;
  },
};
