async function readError(response: Response, fallback: string): Promise<Error> {
  try {
    const body = (await response.json()) as { message?: string };
    return new Error(body.message ?? fallback);
  } catch {
    return new Error(fallback);
  }
}

export const localPreferencesApi = {
  async get<T>(key: string): Promise<T | null> {
    const response = await fetch(`/api/local/preferences?key=${encodeURIComponent(key)}`, {
      cache: "no-store",
    });
    if (!response.ok) throw await readError(response, "Не вдалося завантажити налаштування.");

    const body = (await response.json()) as { value?: T | null };
    return body.value ?? null;
  },

  async getAll<T extends Record<string, unknown>>(): Promise<Partial<T>> {
    const response = await fetch("/api/local/preferences", { cache: "no-store" });
    if (!response.ok) throw await readError(response, "Не вдалося завантажити налаштування.");

    const body = (await response.json()) as { preferences?: Partial<T> };
    return body.preferences ?? {};
  },

  async save(key: string, value: unknown): Promise<void> {
    const response = await fetch("/api/local/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    if (!response.ok) throw await readError(response, "Не вдалося зберегти налаштування.");
  },
};
