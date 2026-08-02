/**
 * Rebuild the Verbatim database from scratch.
 *
 *   npm run seed          # create if missing, refuse to clobber
 *   npm run seed -- --force   # delete and rebuild
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { SCHEMA } from "../src/lib/schema.ts";
import { DEMO_PASSWORD, isEmpty, seedDatabase } from "../src/lib/seed.ts";

const dbPath =
  process.env.VERBATIM_DB ?? path.join(process.cwd(), "data", "verbatim.db");
const force = process.argv.includes("--force");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

if (force) {
  for (const suffix of ["", "-wal", "-shm"]) {
    fs.rmSync(`${dbPath}${suffix}`, { force: true });
  }
  console.log(`Removed existing database at ${dbPath}`);
}

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(SCHEMA);

if (!isEmpty(db)) {
  console.log("Database already has users — nothing to do. Use --force to rebuild.");
  process.exit(0);
}

const started = Date.now();
seedDatabase(db);

const counts = db
  .prepare(
    `SELECT (SELECT COUNT(*) FROM users)         AS users,
            (SELECT COUNT(*) FROM posts)         AS posts,
            (SELECT COUNT(*) FROM follows)       AS follows,
            (SELECT COUNT(*) FROM topic_follows) AS "topic follows",
            (SELECT COUNT(*) FROM likes)         AS likes,
            (SELECT COUNT(*) FROM polls)         AS polls,
            (SELECT COUNT(*) FROM poll_votes)    AS votes,
            (SELECT COUNT(*) FROM notifications) AS notifications`,
  )
  .get() as Record<string, number>;

console.log(`Seeded ${dbPath} in ${Date.now() - started}ms`);
console.table(counts);
console.log(`\nEvery seeded account uses the password: ${DEMO_PASSWORD}`);
console.log("Try signing in as mira_okonkwo, quietcode or saraswati.\n");
