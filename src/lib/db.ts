import "server-only";

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { SCHEMA } from "./schema";
import { isEmpty, seedDatabase } from "./seed";

const DB_PATH =
  process.env.VERBATIM_DB ?? path.join(process.cwd(), "data", "verbatim.db");

declare global {
  // Reuse the handle across hot reloads in development.
  // eslint-disable-next-line no-var
  var __verbatim_db: Database.Database | undefined;
}

function open(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);

  // A blank database is a broken first impression. Fill it once, on creation.
  if (process.env.VERBATIM_NO_SEED !== "1" && isEmpty(db)) {
    seedDatabase(db);
  }
  return db;
}

export const db: Database.Database = globalThis.__verbatim_db ?? open();
if (process.env.NODE_ENV !== "production") globalThis.__verbatim_db = db;

/** Milliseconds since epoch — the single time source for every write. */
export const now = () => Date.now();

/** URL-safe, monotonic-ish, sortable id. */
export function id(prefix = ""): string {
  const t = Date.now().toString(36).padStart(9, "0");
  const r = Math.random().toString(36).slice(2, 10);
  return `${prefix}${t}${r}`;
}
