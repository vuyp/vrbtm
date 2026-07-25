# Verbatim

**A text-first social platform for people who choose their words carefully.**

Verbatim is a complete, working social network — accounts, a ranked and a
chronological feed, threaded replies, quote posts, reposts, likes, bookmarks,
follows, hashtags, trending topics, search, grouped notifications and a command
palette — built on Next.js with SQLite underneath.

## Run it

**In the browser (no setup):**

[**▶ Open in GitHub Codespaces**](https://codespaces.new/vuyp/vrbtm?ref=claude/verbatim-social-platform-x77qks)

The devcontainer installs dependencies and starts the dev server
automatically; the database seeds itself on the first request. When the port-forward notification appears, open port
**3000** — or find it in the **Ports** tab. The forwarded URL is private to your
GitHub account; use *Ports → Visibility → Public* to share it.

**Locally:**

```bash
npm install
npm run dev          # http://localhost:3000
```

Either way the database creates and seeds itself on first run. There is nothing
to configure.

## Signing in

Every seeded account uses the password `verbatim`. The sign-in page also offers
one-click entry as two of them. Good starting points:

| Handle | Who |
| --- | --- |
| `mira_okonkwo` | Typographer, most-engaged account |
| `saraswati` | Climate scientist, long reply threads |
| `quietcode` | Compiler engineer |
| `tomas_bley` | Urbanist |

Or create a new account — it's pre-followed into the three most-followed voices
so the first session has something to read.

## What's in it

**Feeds.** *For you* ranks by engagement with a quadratic time decay and a
weighting toward accounts you follow. *Following* is strictly chronological and
includes reposts from people you follow. *Latest* is everything, newest first.
Every list pages itself as you scroll.

**Conversations.** Replies are properly threaded — a post page shows its
ancestor chain, the focused post, and its replies ranked by engagement. Quote
posts embed the original in full.

**Discovery.** Hashtags are indexed as posts are written and drive the trending
panel and topic pages. Search covers posts, people and topics. `⌘K` opens a
command palette with type-ahead over people and topics plus every navigation
action.

**Keyboard.** `N` compose · `/` search · `G` then `H`/`E`/`N`/`B`/`P` to
navigate · `T` toggle theme · `?` for the full list.

**Design.** Ink-on-black and ink-on-paper themes, resolved before first paint so
there's no flash. Avatars and profile banners are generated deterministically
from each handle — no uploads, no broken images. Every colour is a semantic
token that swaps per theme, so no component carries a `dark:` variant.

## Architecture

```
src/
  app/
    (app)/          Signed-in shell: sidebar, feed column, right rail
    (auth)/         Split-screen sign in / sign up
    page.tsx        Landing page
  components/       UI — post card, composer, feed, palette, nav, …
  lib/
    schema.ts       Tables, indexes, and the counter triggers
    db.ts           Connection, first-run seeding
    queries.ts      All reads
    actions.ts      All writes (server actions)
    seed-data.ts    The seeded community
scripts/
  seed.mts          Rebuild the database
  smoke.mjs         End-to-end browser test
  shots.mjs         Screenshot every surface in both themes
```

A few decisions worth knowing about:

- **Counters live in SQL triggers.** `like_count`, `follower_count` and friends
  are maintained by triggers rather than application code, so they cannot drift
  no matter which path writes to the tables.
- **One projection for every post list.** Feeds, threads, profiles, bookmarks,
  search and tag pages all run through a single hydration query, which is why a
  post looks and behaves identically everywhere.
- **Sessions are server-side.** An opaque id in an httpOnly cookie, backed by a
  `sessions` row; passwords are scrypt with a per-password salt.
- **Base CSS is layered.** Base element styles sit inside Tailwind's `base`
  layer — unlayered CSS outranks every utility, which silently breaks things
  like `text-canvas` on a `<button>`.

## Commands

```bash
npm run dev        # development server
npm run build      # production build
npm start          # serve the production build
npm run reseed     # wipe and rebuild the database
npm run typecheck  # tsc --noEmit
npm run smoke      # end-to-end browser test (needs a running server)
npm run shots      # screenshot every page, light and dark
```

`smoke` and `shots` take an optional base URL:
`npm run smoke -- http://localhost:3000`.

## Notes

The database file lives at `data/verbatim.db` and is gitignored. Set
`VERBATIM_DB` to move it, or `VERBATIM_NO_SEED=1` to skip first-run seeding.

Cloud dev environments serve the app from a different hostname than the server
binds to, and Next.js rejects Server Actions whose `Origin` doesn't match the
forwarded host — which looks like every button silently doing nothing. The
Codespaces and Gitpod preview domains are trusted in `next.config.ts`; add any
other host with `VERBATIM_ALLOWED_ORIGINS=my-host.example.com` at build time.

Because the data lives in a SQLite file on disk, deploy this to somewhere with
a persistent filesystem (a container, a VM, Fly, Railway). On a read-only or
per-request-ephemeral serverless filesystem, writes will not survive.

Everything posted on Verbatim is public. Bookmarks are the one private surface.
