/**
 * Minimal typings for the subset of Node's built-in `node:sqlite` API used by
 * the local persistence driver. The repository targets @types/node 20, which
 * predates these declarations.
 */
declare module "node:sqlite" {
  export interface SqliteRunResult {
    changes: number;
    lastInsertRowid: number | bigint;
  }

  export class StatementSync {
    run(...params: unknown[]): SqliteRunResult;
    all(...params: unknown[]): unknown[];
    get(...params: unknown[]): unknown | undefined;
  }

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}
