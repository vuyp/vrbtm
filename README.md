# Verbatim

**A text-first social platform for people who choose their words carefully.**

Verbatim is a complete, working social network — accounts, four feeds, threaded
conversations, threads you compose in one sitting, polls, edits that keep their
history, quote posts, reposts, likes, bookmarks, follows, followable topics,
per-post reply controls, muting and blocking, full-text search with operators,
grouped notifications, a command palette and a reading-preferences layer — built
on Next.js with SQLite underneath.

## Run it

**In the browser (no setup):**

[**▶ Open in GitHub Codespaces**](https://codespaces.new/vuyp/vrbtm?ref=claude/ui-ux-overhaul-features-jtdgbb)

The devcontainer installs dependencies and starts the dev server
automatically; the database seeds itself on the first request. When the
port-forward notification appears, open port **3000** — or find it in the
**Ports** tab. The forwarded URL is private to your GitHub account; use
*Ports → Visibility → Public* to share it.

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
| `mira_okonkwo` | Typographer, most-engaged account, has a pinned and edited post |
| `saraswati` | Climate scientist, long reply threads |
| `quietcode` | Compiler engineer, runs a poll |
| `tomas_bley` | Urbanist |

Or create a new account — sign-up leads into a two-step onboarding that lets you
pick the people and topics your first session is built from.

## What's in it

**Feeds.** *For you* ranks by engagement with a quadratic time decay, weighted
toward accounts you follow and topics you've chosen. *Following* is strictly
chronological and includes reposts from people you follow. *Topics* is
everything written under the subjects you follow, whoever wrote it. *Latest* is
everything, newest first. Every list pages itself as you scroll and remembers
where you'd got to when you come back.

**Composing.** Typing `@` or `#` opens an inline picker, driven entirely from
the keyboard. Keep going past the limit and the composer becomes a thread —
numbered parts, chained together, published as one. Attach a poll with up to
four choices and a deadline. Decide per post whether everyone, the people you
follow, or only the people you mentioned may reply. Unposted text — including
thread parts and a half-built poll — is kept per context, so closing the modal
never loses it.

**Polls.** Before you answer, a poll is a list of buttons; after, it's a chart
that fills in behind the labels that were already there. One vote each, final,
with a live countdown. Authors see where their own question stands without
voting in it.

**Editing, on the record.** A post can be revised for 24 hours. Every earlier
wording stays readable to anyone who opens its history, because the replies
underneath were answering something and that something doesn't get to disappear.

**Conversations.** A thread is rendered as branches, not a flat run of replies:
each direct reply carries a glimpse of the discussion beneath it, connected by a
rail, with a link into the deeper sub-thread. Replies sort by relevance, newest
or oldest. A post page shows its ancestor chain, the focused post, the author's
own continuation, and who liked or reposted it.

**Discovery.** Hashtags are indexed as posts are written and drive the trending
panel and topic pages — each with a seven-day sparkline, because volume alone
can't tell you whether a topic is arriving or leaving. Follow a topic the same
way you'd follow a person. Search runs on SQLite's FTS5 index and understands
operators: `from:handle`, `#topic`, `has:poll`, `has:links`, `min:50`.

**Moderation.** Muting is one-directional and silent — their posts leave your
feeds and notifications, and they're never told. Blocking is symmetric and
total: neither of you sees the other, and any follow between you is removed.
Both are listed and reversible under *Settings → Privacy*.

**Reading preferences.** Five accents, two densities, four text sizes, a serif
reading mode for post bodies, a motion switch and an option to hide counts in
the feed. All resolved before first paint, so none of them is ever seen being
applied.

**Keyboard.** `J`/`K` move through the feed and `Enter` opens the selected post;
`L` likes it, `R` replies, `S` reposts, `B` bookmarks. `N` compose · `/` search ·
`G` then `H`/`E`/`T`/`N`/`B`/`P`/`S` to navigate · `T` toggle theme · `?` for the
full list. Dialogs trap Tab and hand focus back to whatever opened them.

**Design.** Ink-on-black and ink-on-paper themes. Avatars and profile banners are
generated deterministically from each handle — no uploads, no broken images.
Colour *and* type are semantic tokens: components ask for `text-meta` or
`bg-surface`, never a pixel size or a `dark:` variant, so how a timestamp reads
is decided once.

## Architecture

```
src/
  app/
    (app)/          Signed-in shell: sidebar, feed column, right rail
    (auth)/         Split-screen sign in / sign up
    page.tsx        Landing page
  components/       UI — post card, composer, poll, feed, palette, nav, …
  lib/
    schema.ts       Tables, indexes, counter triggers, the FTS5 index
    db.ts           Connection, migrations, first-run seeding
    queries.ts      All reads
    actions.ts      All writes (server actions)
    preferences.ts  Reading preferences and their pre-paint bootstrap
    seed-data.ts    The seeded community
scripts/
  seed.mts          Rebuild the database
  smoke.mjs         End-to-end browser test
  shots.mjs         Screenshot every surface in both themes
```

A few decisions worth knowing about:

- **Counters live in SQL triggers.** `like_count`, `follower_count`, poll vote
  totals and friends are maintained by triggers rather than application code, so
  they cannot drift no matter which path writes to the tables.
- **One projection for every post list.** Feeds, threads, profiles, bookmarks,
  search and tag pages all run through a single hydration query, which is why a
  post looks and behaves identically everywhere. Polls attach in two extra
  queries for a whole page, not two per post.
- **Migrations are additive and idempotent.** `CREATE TABLE IF NOT EXISTS` does
  nothing to a table that already exists, so a database from an earlier version
  would keep its old shape forever. `db.ts` adds each new column only when it is
  genuinely absent.
- **FTS5 is optional at runtime.** It's a compile-time SQLite option, so the
  index is built in a `try` and search falls back to `LIKE` rather than the whole
  database refusing to open.
- **Reply policies are enforced, not drawn.** The composer hides the reply box
  when you can't use it, and `createPostAction` checks the same rule again — a
  policy the server doesn't check isn't a policy.
- **Blocks are honoured at the source.** A blocked account's notifications are
  never written rather than filtered out on the way to the screen.
- **Preferences are resolved before paint.** One inline script sets `data-theme`,
  `data-accent`, `data-density`, `data-type`, `data-face` and `data-motion` on
  `<html>`; CSS reads the attributes. No component asks what the density is.
- **Sessions are server-side.** An opaque id in an httpOnly cookie, backed by a
  `sessions` row; passwords are scrypt with a per-password salt.
- **Base CSS is layered.** Base element styles sit inside Tailwind's `base`
  layer — unlayered CSS outranks every utility, which silently breaks things
  like `text-canvas` on a `<button>`.
- **Focus history is tracked, not sampled.** A dialog can't read
  `document.activeElement` on mount — React applies `autoFocus` during commit,
  so it would restore focus to itself. `lib/focus-history.ts` records the last
  element focused outside any dialog instead.
- **Feed rows animate with `backwards` fill.** An element left in a filling
  animation keeps the stacking context its transform created, which trapped
  hover cards beneath later rows.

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
