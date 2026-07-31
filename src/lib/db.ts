import "server-only";

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { FTS_SCHEMA, SCHEMA } from "./schema";
import { isEmpty, seedDatabase } from "./seed";

const DB_PATH =
  process.env.VERBATIM_DB ?? path.join(process.cwd(), "data", "verbatim.db");

declare global {
  // Reuse the handle across hot reloads in development.
  // eslint-disable-next-line no-var
  var __verbatim_db: Database.Database | undefined;
  // eslint-disable-next-line no-var
  var __verbatim_fts: boolean | undefined;
}

/**
 * Columns added after the first release.
 *
 * `CREATE TABLE IF NOT EXISTS` silently does nothing when the table already
 * exists, so a database created by an earlier version would keep its old shape
 * forever. Each entry is applied only when the column is genuinely absent,
 * which makes running this on every boot free and idempotent.
 */
const ADDED_COLUMNS: { table: string; column: string; definition: string }[] = [
  { table: "users", column: "pinned_post_id", definition: "TEXT" },
  { table: "users", column: "onboarded_at", definition: "INTEGER" },
  {
    table: "posts",
    column: "reply_policy",
    definition: "TEXT NOT NULL DEFAULT 'everyone'",
  },
  { table: "posts", column: "edited_at", definition: "INTEGER" },
  { table: "posts", column: "thread_index", definition: "INTEGER" },
];

function migrate(db: Database.Database): void {
  for (const { table, column, definition } of ADDED_COLUMNS) {
    const present = (
      db.pragma(`table_info(${table})`) as { name: string }[]
    ).some((c) => c.name === column);
    if (!present) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

/**
 * Build the search index if this SQLite has FTS5, and backfill it for any post
 * written before the index existed. Returns whether search can use it.
 */
function installSearchIndex(db: Database.Database): boolean {
  try {
    db.exec(FTS_SCHEMA);
  } catch {
    return false; // SQLite built without FTS5 — searchPosts falls back to LIKE
  }
  const { n } = db.prepare(`SELECT COUNT(*) AS n FROM posts_fts`).get() as {
    n: number;
  };
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM posts`).get() as {
    total: number;
  };
  if (n !== total) {
    db.exec(`DELETE FROM posts_fts`);
    db.exec(`INSERT INTO posts_fts (post_id, body) SELECT id, body FROM posts`);
  }
  return true;
}

function open(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  migrate(db);

  // A blank database is a broken first impression. Fill it once, on creation.
  if (process.env.VERBATIM_NO_SEED !== "1" && isEmpty(db)) {
    seedDatabase(db);
  }

  globalThis.__verbatim_fts = installSearchIndex(db);
  return db;
}

export const db: Database.Database = globalThis.__verbatim_db ?? open();
if (process.env.NODE_ENV !== "production") globalThis.__verbatim_db = db;

/** Whether the full-text index is available on this build of SQLite. */
export const hasFullText = (): boolean => globalThis.__verbatim_fts === true;

/** Milliseconds since epoch — the single time source for every write. */
export const now = () => Date.now();

/** URL-safe, monotonic-ish, sortable id. */
export function id(prefix = ""): string {
  const t = Date.now().toString(36).padStart(9, "0");
  const r = Math.random().toString(36).slice(2, 10);
  return `${prefix}${t}${r}`;
}
