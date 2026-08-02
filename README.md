# Verbatim

**Social media for people who write.**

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

Or create a new account — it's pre-followed into the three most-followed accounts
so the first session has something to read.

## What's in it

**Feeds.** *For you* ranks by engagement with a quadratic time decay and a
weighting toward accounts you follow. *Following* is strictly chronological and
includes reposts from people you follow. *Latest* is everything, newest first.
Every list pages itself as you scroll.

**Composing.** Typing `@` or `#` opens an inline picker — people you follow
first, then prefix matches — driven entirely from the keyboard. Unposted text is
kept per context, so closing the modal or navigating away never loses a draft.
Posts appear in the feed the moment they're written, and a pill announces
anything published by other people since you loaded the page.

**Conversations.** A thread is rendered as branches, not a flat run of replies:
each direct reply carries a glimpse of the discussion beneath it, connected by a
rail, with a link into the deeper sub-thread. A post page shows its ancestor
chain, the focused post, and who liked or reposted it.

**Discovery.** Hashtags are indexed as posts are written and drive the trending
panel and topic pages. Search covers posts, people and topics. `⌘K` opens a
command palette with type-ahead over people and topics plus every navigation
action.

**Reading people.** Hovering a name or portrait opens a profile card — bio,
reach, whether they follow you, and a follow button — without leaving the page.
Every post's engagement is inspectable: the facepile and counts on a post lead to
the full list of who liked or reposted it.

**Keyboard.** `J`/`K` move through the feed and `Enter` opens the selected post ·
`N` compose · `/` search · `G` then `H`/`E`/`N`/`B`/`P` to navigate · `T` toggle
theme · `?` for the full list. Dialogs trap Tab and hand focus back to whatever
opened them.

**Design.** A dark and a light theme, resolved before first paint so there's no
flash. Avatars and profile banners are generated from each handle out of a
closed, hand-picked palette — no uploads, no broken images, and no two accounts
next to each other that look like they came from different products. Colour,
type *and* controls are tokens: components ask for `text-meta`, `bg-surface` or
`btn btn-primary`, never a pixel size or a `dark:` variant, so how a timestamp
reads — or how tall a button is — is decided once.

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
- **Focus history is tracked, not sampled.** A dialog can't read
  `document.activeElement` on mount — React applies `autoFocus` during commit,
  so it would restore focus to itself. `lib/focus-history.ts` records the last
  element focused outside any dialog instead.
- **Feed rows animate with `backwards` fill.** An element left in a filling
  animation keeps the stacking context its transform created, which trapped
  hover cards beneath later rows.
- **The right rail is on every route.** Hiding it on Explore and Search left a
  340px hole beside the column; instead `RightRail` drops whichever *panel*
  would repeat the page it sits next to.
- **Sticky offsets come from `--header-h`.** Profile tabs and the "new posts"
  pill park under the column header by variable, not by a magic number that
  drifts whenever the title's type size changes.

## Commands

```bash
npm run dev        # development server
npm run build      # production build
npm start          # serve the production build
npm run reseed     # wipe and rebuild the database
npm run typecheck  # tsc --noEmit
npm run smoke      # end-to-end browser test (needs a running server)
npm run shots      # screenshot every page, signed in and out, light and dark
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
