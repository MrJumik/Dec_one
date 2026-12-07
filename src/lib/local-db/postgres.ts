import pg, { type PoolClient } from "pg";

const { Pool } = pg;

type PoolType = InstanceType<typeof Pool>;

const globalForPostgres = globalThis as unknown as {
  __decemberOnePostgresPool?: PoolType;
};

function getConnectionString(): string {
  return (
    process.env.LOCAL_POSTGRES_URL ??
    "postgresql://localhost:5432/december_one"
  );
}

/** Server-only Postgres pool. Never import this from a client module. */
export function getPostgresPool(): PoolType {
  if (globalForPostgres.__decemberOnePostgresPool) {
    return globalForPostgres.__decemberOnePostgresPool;
  }

  const pool = new Pool({
    connectionString: getConnectionString(),
    max: 10,
    idleTimeoutMillis: 30_000,
  });

  // Surface configuration errors early instead of failing on an unrelated request.
  pool.on("error", (error) => {
    console.error("[Local Postgres] idle client error:", error);
  });

  globalForPostgres.__decemberOnePostgresPool = pool;
  return pool;
}

export async function withPostgresClient<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPostgresPool().connect();
  try {
    return await callback(client);
  } finally {
    client.release();
  }
}
