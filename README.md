# Vernex CRM Board

An **admin-only** internal tool for Vernex, a PR agency. There is no client
login and no client-facing surface at all — every account is a Vernex team
member with full access. The team tracks clients through a batch-based
pipeline board (Kanban-style, grouped by stage) and keeps a linked Finance
page for revenue/cost/gross-profit per client.

> This app previously had a client-facing portal. That entire model
> (client logins, placements, questionnaires, drafts) was removed in the CRM
> revamp — see "Data model" below for what replaced it, and
> `prisma/migrations/20260816134041_crm_revamp/migration.sql` for exactly
> what changed.

---

## Tech stack

| Layer          | Choice                                                             |
| -------------- | ------------------------------------------------------------------- |
| Framework      | [Next.js 14](https://nextjs.org) (App Router, TypeScript) — one codebase for frontend + backend API routes |
| Database       | PostgreSQL, via [Prisma ORM](https://www.prisma.io)                 |
| Auth           | [NextAuth.js](https://next-auth.js.org) (Credentials provider, JWT sessions), passwords hashed with bcrypt |
| Styling        | Tailwind CSS, Fraunces/Inter/Sora/Space Grotesk fonts, token-driven dark theming (3 colors + Batman Mode) |
| Drag-and-drop  | [@dnd-kit/core](https://dndkit.com) — actively maintained, no legacy `findDOMNode` issues, works cleanly with React 18 Strict Mode |
| Validation     | Zod, on both client forms and every API route                       |
| File storage   | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) for client image/document attachments |

---

## How the app is organized

```
prisma/
  schema.prisma          # User, Batch, Client, FinanceEntry, Stage/Slot enums
  migrations/             # versioned schema history (see migration_lock.toml)
  seed.ts                 # creates a demo admin + a few standalone clients + batches + finance entries
src/
  app/
    login/                 # sign-in page (only entry point — no signup)
    (admin)/admin/          # the whole app: CRM board, Finance, account
      page.tsx               # CRM Board (fetches batches AND unassigned clients)
      BoardView.tsx           # board state + all mutations + the DndContext (drag-and-drop)
      StageColumn.tsx          # one pipeline stage's column — also a dnd-kit drop target
      BatchCard.tsx             # one batch (up to 5 clients) — also a dnd-kit drag source
      ClientRow.tsx              # one client: status selector, slot toggle, attachments — also a drag source when standalone
      AddClientModal.tsx          # the ONLY way a single client is created (always into Questionnaire Not Received)
      CreateBatchModal.tsx         # groups EXISTING unassigned clients into a new batch
      ThemeSelector.tsx          # 3-color popover picker + separate Batman Mode toggle (src/lib/themes.ts) — sits at the bottom of the page
      finance/                  # Finance page
        page.tsx                  # server component: fetches entries, computes totals
        FinancePageClient.tsx      # stacked layout, lifts live gross-profit total
        GrossProfitScreen.tsx       # the full-width "TV" hero: total gross profit + logo + quote
        VernexLogo.tsx                # Batman-Mode-only logo, with a graceful text fallback
        FinanceTable.tsx              # entries table, inline edit/delete, totals row
        AddFinanceEntryModal.tsx       # compact 2-column "Add Client" form
        QuoteRotator.tsx                 # rotating quote, docked to the screen's bottom-left corner
      account/                 # change password
    api/
      admin/clients/            # POST creates a single standalone client (always Questionnaire Not Received)
      admin/batches/            # POST groups existing unassigned clients into a batch
      admin/clients/[id]/        # edit client (status/slot/unassign), delete — same endpoint drag-drop and the status selector both call
      admin/files/                 # authenticated attachment download
      admin/finance/                 # finance entry CRUD
      account/password/            # change own password
      auth/[...nextauth]/           # NextAuth handler
  components/               # Nav (left/center/right header), PasswordForm, SignOutButton
  lib/                      # db client, auth config, zod schemas, stages, themes, blob storage, useCurrentTheme
  middleware.ts              # requires a session on every /admin/* route
  types/                     # NextAuth session typing + shared serialized-model types
```

---

## Data model

See `prisma/schema.prisma` for the full definitions. In short:

- **`User`** — a Vernex team member. No role field: every account is a full
  admin.
- **`Client`** — a pipeline entry. Can exist **unassigned** (its own `stage`
  field, sitting directly in a column) or **assigned** to a `Batch` (in
  which case the batch's `stage` is what's displayed — the whole batch
  moves as one unit, not individual clients within it). There is exactly
  **one** way to create a client on its own:
  `POST /api/admin/clients` — the board's top-level **"+ Add Client"**
  button, always into `QUESTIONNAIRE_NOT_RECEIVED` (no stage picker; that's
  deliberate — see the brief this implements). Clients can also be created
  already assigned, via `POST /api/admin/batches/[id]/clients` ("+ Add
  Client" inside an existing batch card). **There is no automatic client or
  batch creation anywhere** — nothing in this app ever forms a batch, or
  invents a client, on its own; both creation paths are explicit button
  presses with a form.

  Each `Client` also carries:
  - `name`, `publication` (the same "publication" concept shown on the
    Finance page)
  - `stage` — only meaningful while unassigned. Changed two ways that are
    kept in sync **by construction**, not convention: the always-visible
    status dropdown on a standalone client's card, and dragging its card
    into a different column (`BoardView.tsx`'s `onDragEnd`). Both call the
    exact same `handleMoveStandaloneClient` — there's no second code path
    that could drift out of sync with the first.
  - `slot` — a single `Slot` enum (`NONE` / `SLOT1` / `SLOT2`), not two
    independent booleans. This is deliberate: the "#1 Slot" / "#2 Slot"
    highlight is **mutually exclusive by construction** — the type itself
    can't represent both at once.
  - `linkUrl`, `imageKey`/`imageName`, `documentKey`/`documentName` — one
    attached link, image, and draft document. Draft/image/link status is
    surfaced as badges + inline view links directly on the collapsed
    client row — no click-through needed just to check what's attached.
    See "File storage" below.
- **`Batch`** — a container of up to 5 clients that move through the
  pipeline together. Has a `stage`, a `position` (sort order within that
  stage's column), a sequential display `label` ("Batch 24", shown with a
  📁 emoji), and a `featureType` (`"MSN Features"` by default, or any
  free-form value typed in when "Other Features…" is chosen). `label` is
  assigned once, at creation, from the Postgres sequence
  `"Batch_label_seq"` via `nextval()`. There is intentionally no
  `count/max` ("5/5") display anywhere in the UI; the 5-client cap is
  enforced silently, server-side only. **A batch is only ever created by
  `POST /api/admin/batches`, from clients that already exist and are
  currently unassigned** — the admin selects them in `CreateBatchModal.tsx`
  (a checklist, not a form for typing new names). Moving a batch works the
  same dual way as a client: the stage dropdown in its header, or dragging
  the whole card by its `⠿` grip — both call `handleMoveBatch`. Deleting a
  batch does **not** delete its clients: the FK is `onDelete: SetNull`, and
  the API stamps the batch's stage onto each client first, so they
  reappear as standalone cards exactly where the batch was.
- **`FinanceEntry`** — a standalone ledger row: `clientName`, `publication`,
  `totalPayment`, `totalCost`. Gross profit is **not stored** — it's
  computed as `totalPayment - totalCost` wherever it's displayed.

### Pipeline stages (in order)

```
Questionnaire Not Received → Questionnaire Received → Drafting In Process →
Draft Ready → Sent To Clients → Changes Required → Ready For Publishing → Published
```

Order and labels live in `src/lib/stages.ts`, not the database. Two stages
get special board treatment, both fixed regardless of the selected theme:

- **Questionnaire Not Received** and **Questionnaire Received** get a
  dashed border — they read as one paired intake zone at the start of the
  pipeline (this is also where every new client lands).
- **Changes Required** always renders in red (heading and cards), whichever
  of the four themes is active.

### How clients/batches/slots/drag-and-drop work in practice

1. Click **+ Add Client** (top of the board) to add exactly one client
   (name + publication); it lands in "Questionnaire Not Received"
   automatically — there's no stage picker in this form.
2. Click **+ Create Batch** to open a checklist of every currently
   unassigned client on the board; select up to 5 and submit. The batch is
   created (labeled sequentially, "MSN Features" by default) in whichever
   stage the first selected client was in.
3. Inside an existing batch card, its own **+ Add Client** creates one more
   client already assigned to that batch, respecting the 5-cap silently.
4. **Move any client or batch card two ways, always in sync:**
   - **Drag and drop**: click-hold the card's grip (`⠿` — on the client
     name for a standalone client, on the batch label for a batch card)
     and drag it into a different stage column. The column being dragged
     over highlights (`StageColumn.tsx`'s `useDroppable` + `isOver`); a
     lifted preview of the card follows the cursor (`DragOverlay` in
     `BoardView.tsx`); dropping calls the same handler the dropdown would.
   - **Status dropdown**: a standalone client's card always shows a status
     select; a batch's header always shows one too. Picking a new stage
     moves the card immediately.

   Both paths end up calling `handleMoveStandaloneClient` /
   `handleMoveBatch` in `BoardView.tsx` — there is exactly one code path
   per move, not two that could disagree.
5. Every client row always shows a Draft/Image/Link badge and inline view
   links for whatever's attached, with no click needed. Click the row
   itself (not the grip) to "open" it — this reveals the #1/#2 slot
   toggle and the image/draft attach buttons.
6. Toggling **#1 Slot** puts a star next to the client's name and a primary
   (amber) highlight ring on their row; toggling **#2 Slot** gives a
   secondary (sky blue) highlight and automatically clears #1 if it was
   set (and vice versa). Clicking an already-active slot turns it off.
7. Removing a client from a batch ("Remove from batch") **unassigns** it —
   it reappears as a standalone card in the batch's current stage. This is
   different from "Delete client" on a standalone card, which permanently
   removes it.

All of this is optimistic in the UI (`BoardView.tsx` updates local state
immediately, then fires the request) so it feels instant; a few actions
that reshuffle clients between the two state slices (batch delete, client
unassign) resync from the server afterward instead of guessing the merge
locally.

### Drag-and-drop implementation notes

- `BoardView.tsx` wraps the whole board in a single `<DndContext>` with a
  `PointerSensor` using a small activation distance (6px) — this is what
  lets a plain click on a card (to expand it) or a click on a `<select>`/
  button inside one still work normally; only a real drag gesture starts a
  drag.
- Drag sources use `useDraggable` (`BatchCard.tsx`, `ClientRow.tsx` when
  rendered standalone) with ids like `batch:<id>` / `client:<id>`; drop
  targets use `useDroppable` (`StageColumn.tsx`) with the `Stage` value
  itself as the id, so `onDragEnd` just reads `event.over.id` straight as
  the destination stage.
- Only standalone clients and whole batches are draggable — a client
  that's already inside a batch is not individually draggable, matching
  the "whole batch moves as one unit" rule; to move just one client out,
  use "Remove from batch" (unassign) first.

### Client search

A debounced (200ms) search box sits in the board's top action bar
(`BoardView.tsx`), matching client names case-insensitively across
**both** standalone cards and clients inside batches. It doesn't hide
anything — non-matching cards dim to low opacity instead of disappearing,
so the board's layout never jumps around while typing. Any batch
containing a match auto-expands for the duration of the search (overriding
the admin's own collapsed/expanded preference for that batch without
overwriting it in `sessionStorage`), so a match never stays hidden inside
a collapsed folder. Clearing the search box returns everything to normal.

### Theming

Three color palettes — Blue, Green, Red — plus Batman Mode as a separate
mode, all controlled from **the bottom of the CRM board page**
(`ThemeSelector.tsx`). The UI is deliberately two pieces, not one flat row
of buttons: a single "Color" button opens a small animated popover to pick
one of the 3 colors, and a separate "🦇 Batman Mode" pill toggles Batman on
top of whichever color was last selected — toggling it back off restores
that color (remembered in its own `localStorage` key,
`vernex-board-color-theme`) rather than resetting to the default.
Theming is **token-driven and full-surface**: every themed color in the
app (nav, board, Finance page — background included, not just accents) is
one of a small set of CSS custom properties defined once in
`src/app/globals.css` and scoped under `html[data-theme="..."]`:

```
--bg              page background
--surface          panel/column background
--card              batch card / table row background
--border             border color (medium weight — 2px on cards/columns/panels)
--text-primary        primary text
--text-secondary       muted/secondary text
--accent                 the theme's brand color (buttons, highlights, links)
--accent-contrast          text color used on top of --accent
```

No component hardcodes a background color or hex value — everything reads
one of these tokens. Selecting a theme sets `data-theme` on `<html>` and
writes it to `localStorage` (`vernex-board-theme`); every component
repaints immediately. Because the CRM board and Finance page both read the
same `<html>` attribute and the same `localStorage` key, **they always
stay in sync**. An inline script in `src/app/layout.tsx` re-applies the
saved theme before first paint, so there's no flash of the wrong theme on
reload. `src/lib/useCurrentTheme.ts` is the one place a component reacts
to a theme change *in JavaScript* (not just CSS) — it watches `data-theme`
via a `MutationObserver`, used by the Finance page to know when to
show/hide the Batman-only logo.

All 3 color themes use a **dark**-tinted background, a two-stop accent
gradient (`--accent` / `--accent-2`), and a soft radial glow — only the
hue and composition change. Batman Mode goes to pure black with gold
(`#FFD700`) accents, plus a low-opacity bat-logo watermark integrated into
the page background (see "Batman logo assets" below). "Changes Required"
always renders in red regardless of theme (a fixed exception, not
token-driven).

### Branding — logo assets

Both logo placements are plain static files under `public/` (Next.js
serves anything in `public/` straight from the site root — no build step
or config needed, and the directory doesn't need to exist ahead of time;
just create it and drop the file in):

- **Header + login (`BrandLogo.tsx`, `src/components/`)** — a small mark
  shown beside the "Vernex" wordmark in the top-left of every page's header
  (`Nav.tsx`) and above the sign-in form (`login/page.tsx`). Requests
  `/vernex-logo.png` → save your file at:
  ```
  public/vernex-logo.png
  ```
  If that file is missing, `BrandLogo` just renders nothing (not a broken-
  image icon, and not a text fallback either — the "Vernex" text right
  next to it already carries the brand name).
- **Finance dashboard, Batman Mode only (`GrossProfitScreen.tsx`)** — a
  large, low-opacity watermark placed directly behind the gross-profit
  figure (not the whole page). Requests `/batman-logo.png` → save your
  file at:
  ```
  public/batman-logo.png
  ```
  Rendered as a centered, `pointer-events: none`, 10%-opacity `<img>`
  behind the number, shown only when `useCurrentTheme()` reports
  `'batman'` — every other theme shows nothing there. If the file is
  missing, the `<img>`'s `onError` hides it entirely, so Batman Mode never
  shows a broken-image icon.

Both are optional and independent — add one, the other, or both.

### Finance dashboard

`FinancePageClient.tsx` owns the entries list (lifted up from
`FinanceTable.tsx` so the whole dashboard reacts live to adds/edits/
deletes, no reload) and derives every aggregate below from that one array
— nothing is double-counted or independently computed:

1. **Greeting** — "Good morning/afternoon/evening 👋" (by local time of
   day) plus the logged-in admin's real name, pulled server-side from
   `requireUser()` in `finance/page.tsx` and passed down as a prop.
2. **`GrossProfitScreen.tsx`** — the "TV" hero panel, full-width and
   centered, showing the **selected month's** gross profit as a bold 3D
   text treatment (`.gross-profit-3d` in `globals.css`, in the Space
   Grotesk display font) with an eased count-up animation whenever the
   selected month changes. See "Branding" above for the Batman-only
   watermark behind it.
3. **`StatsRow.tsx`** — three small stat cards: Clients closed and Avg /
   client are both scoped to the selected month; Best month is
   deliberately global (your all-time high, independent of the selector).
4. **`MonthlyBarChart.tsx`** — "Your gross profit by month": a custom CSS
   bar chart (no charting library — the token-driven color/animation needs
   here were simpler to hand-roll than to theme a 3rd-party chart), one
   bar per month that has at least one entry, bars growing up from zero on
   mount. **This component doubles as the month selector** — each bar is a
   button; clicking one filters the hero figure and stat row to that
   month, rather than having a separate redundant selector control.
5. **`MotivationalFooter.tsx`** — a short encouraging line, fading to a
   new random one every ~12s. Replaces the previous businessperson-quote
   rotator that lived on this page in an earlier iteration.
6. **`AddFinanceEntryModal.tsx`** — the compact, square/2-column entry
   form (Client Name and Publication full-width, then a Month picker, then
   Total Payment and Total Cost side-by-side). Shows the computed gross
   profit live as you type.
7. **`FinanceTable.tsx`** — the full entries table below the dashboard,
   with a Month column, inline edit/delete per row, and a totals row.

**Monthly aggregation data model**: `FinanceEntry.entryDate` (added this
pass — see `prisma/migrations/20260817140000_finance_entry_date/`) is
always stored as the 1st of the month, UTC, converted from a plain
`"YYYY-MM"` form value by `entryMonthToDate()` in `src/lib/finance.ts`.
It's deliberately separate from `createdAt`: an admin backfilling or
correcting an entry shouldn't be forced to have it land in whichever
month they happened to type it in. Editing an entry only touches
`entryDate` if the edit form actually included a month — fixing just the
payment amount, for instance, doesn't silently bump the entry into
today's month.

---

## Local setup

### Prerequisites

- Node.js 18.18+ and npm
- A PostgreSQL database (local install, or a free hosted one — see [Neon](https://neon.tech) or [Supabase](https://supabase.com))

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# then edit .env: set DATABASE_URL and NEXTAUTH_SECRET
# generate a secret with: openssl rand -base64 32

# 3. Apply the migration
npm run db:deploy
# (or `npm run db:migrate` if you want to develop against a fresh local db
# and generate further migrations as you go)

# 4. Seed an admin + sample clients/batches + finance entries
npm run db:seed

# 5. Add the Finance page's Batman-Mode logo (optional but recommended)
mkdir -p public && cp /path/to/your/logo.png public/vernex-logo.png

# 6. Run the dev server
npm run dev
```

Visit `http://localhost:3000`. The seed script prints the demo admin
credentials to the console — by default:

- **Admin:** `admin@vernexpr.com` / `ChangeMe123!`

Change this immediately (from the "Account" page) or set
`SEED_ADMIN_PASSWORD` in `.env` before seeding.

Two named team admin accounts are also seeded (`prisma/seed.ts`), with
full access identical to the demo admin above:

- `akram.aslam@vernex.com` / `akram123`
- `haad.abbasi@vernex.com` / `haad123`

They were also inserted directly into the production database via the
`pgcrypto` technique below, so they already work at the live login URL
without needing a re-seed. Sign in at **`/login`** on whichever host
you're using (e.g. `https://vernex-pr.vercel.app/login` in production) —
same form, same session, no separate admin URL.

### Creating additional admin users

There's no self-service signup (by design — no public registration at
all). To add a team member, either:

- Use Prisma Studio (`npm run db:studio`): open `User`, add a row, and set
  `passwordHash` to a bcrypt hash (12 rounds) of their password —
  `node -e "require('bcryptjs').hash('their-password', 12).then(console.log)"`
  will print one.
- Or, if you don't have Node.js locally, insert directly via SQL using
  Postgres's `pgcrypto` extension, which produces bcrypt-compatible hashes:
  ```sql
  CREATE EXTENSION IF NOT EXISTS pgcrypto;
  INSERT INTO "User" (id, email, "passwordHash", name, "createdAt", "updatedAt")
  VALUES (
    gen_random_uuid()::text,
    'name@vernexpr.com',
    crypt('their-password', gen_salt('bf', 12)),
    'Their Name',
    now(), now()
  );
  ```

---

## Environment variables

| Variable               | Required | Description |
| ----------------------- | -------- | ----------- |
| `DATABASE_URL`           | yes      | PostgreSQL connection string |
| `NEXTAUTH_SECRET`        | yes      | Random 32+ byte secret used to sign session tokens. **Never commit this.** |
| `NEXTAUTH_URL`           | yes in production | Canonical URL of the deployment |
| `BLOB_READ_WRITE_TOKEN`  | yes for attachments | Injected automatically once a Vercel Blob store is connected to the project — see "File storage" |
| `SEED_ADMIN_PASSWORD`    | no       | Overrides the demo admin password used by `npm run db:seed` |

---

## Security notes

- Passwords are hashed with bcrypt (12 rounds) — plaintext passwords are never
  stored or logged.
- Sessions are JWT-based (no session table needed) and expire after 8 hours.
- Every mutating API route re-checks the caller's session server-side
  (`requireUser()`) — the middleware route guard is defense-in-depth, not
  the only check. There's only one access level (admin), so there's no
  role/ownership check to get wrong, and no client auth path exists
  anywhere in the codebase.
- All input is validated with Zod on the server, not just the client —
  including the mutually-exclusive `slot` field and every stage value a
  drag-drop or dropdown move can send.
- Attachments are served through an authenticated route
  (`/api/admin/files/[clientId]/[kind]`), not from `public/`, so they can't
  be listed or guessed by an unauthenticated caller.
- Security headers (`X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`) are set on every response — see
  `next.config.mjs`.
- No secrets are hard-coded; everything sensitive comes from environment
  variables and `.env` is gitignored.
- There is intentionally no public "sign up" flow — accounts are only ever
  created directly against the database by someone with DB access.

If you run a formal security review before launch, focus on: rate-limiting
the login route (not included), and rotating `NEXTAUTH_SECRET` if it's
ever exposed.

---

## File storage (client attachments)

Each client on the board can have one attached image and one attached
document (in addition to a plain link field). Files live in
[Vercel Blob](https://vercel.com/docs/storage/vercel-blob)
(`src/lib/storage.ts`), uploaded as `access: 'public'` blobs (the installed
`@vercel/blob` version's types don't expose a per-call `private` option —
see the comment in that file for the exact tradeoff and how to upgrade it
later). The blob URL itself is never sent to the browser: the UI always
links to `/api/admin/files/[clientId]/[kind]`, which checks the caller is
signed in, then fetches the blob server-side and streams the bytes back.

**Setup:** in the Vercel dashboard, go to the project → **Storage** →
**Connect Store** → **Blob** → create a store. This automatically adds a
`BLOB_READ_WRITE_TOKEN` environment variable. Without it, everything else
in the app still works; only image/document attachment uploads will fail.

---

## Deployment

### Recommended: Vercel + Neon

1. **Database** — create a free/low-tier Postgres on [Neon](https://neon.tech)
   or [Supabase](https://supabase.com). Copy the connection string.
2. **File storage** — connect a Vercel Blob store as described above.
3. **Push this repo to GitHub**, then **import it into
   [Vercel](https://vercel.com/new)** (Framework preset "Next.js").
4. **Set environment variables**: `DATABASE_URL`, `NEXTAUTH_SECRET`,
   `NEXTAUTH_URL`.
5. **Add `public/vernex-logo.png`** (the Finance page's Batman-Mode logo)
   before or after your first deploy — see "Finance page" above.
6. **Deploy.** The `build` script (`prisma generate && prisma db push &&
   next build`) reconciles the database schema to match `schema.prisma` as
   part of every build.
7. **Seed once**: `npm run db:seed` against the production `DATABASE_URL`.

### Alternative: Docker on a VPS

A small VPS with Docker Compose running the Next.js app and Postgres works
fine — `next build && next start` behind any reverse proxy, no
Vercel-specific code required.

---

## Ongoing hosting costs (rough, as of 2026)

| Item                              | Est. monthly cost |
| ---------------------------------- | ------------------ |
| Vercel (Hobby → Pro if needed)     | $0–20               |
| Neon/Supabase Postgres (small tier) | $0–25               |
| Vercel Blob (attachments)          | $0–5 for typical internal-tool volume |

Realistic total for a small internal tool: **$0–50/month**.

---

## What to test before relying on this daily

- [ ] Log in, change the seeded admin password
- [ ] Click **+ Add Client** (top of the board); confirm a standalone
      client appears in "Questionnaire Not Received" with no stage picker
      shown in the form
- [ ] Click **+ Create Batch**; confirm the modal lists unassigned clients
      as checkboxes, not a form for typing new names
- [ ] Confirm there is no way to create a batch or a client other than
      those two explicit buttons — reload the board and confirm no new
      batch/client ever appears on its own
- [ ] **Drag** a standalone client card by its `⠿` grip into a different
      stage column; confirm it lands there and the column highlights while
      dragging over it
- [ ] **Drag** a whole batch card by its `⠿ 📁 Batch N` label into a
      different column; confirm all its clients move with it
- [ ] Use a client's status dropdown to move it to a different stage;
      confirm it matches what dragging would have done (same endpoint)
- [ ] Click a client, turn on #1 Slot, then click #2 Slot; confirm #1
      automatically turns off (and vice versa)
- [ ] "Remove from batch" a client; confirm it reappears as a standalone
      card rather than disappearing; delete a whole batch and confirm its
      clients reappear as standalone cards too
- [ ] Confirm every client row shows Draft/Image/Link badges without
      clicking into it
- [ ] Confirm the theme selector sits at the very bottom of the CRM board
      page
- [ ] Open the color popover, switch through all 3 colors, and toggle
      Batman Mode on/off; confirm Batman restores your last color rather
      than resetting to Blue, and that nav/board/Finance page all repaint
      together and stay in sync between pages
- [ ] On the Finance page, confirm the gross-profit screen is full-width,
      centered, and clearly the largest element; confirm the Vernex logo
      shows ONLY in Batman Mode (falls back to a text wordmark if
      `public/vernex-logo.png` is missing); confirm the quote is docked in
      the screen's bottom-left corner
- [ ] Confirm `/admin/*` requires login, and there is no client-facing
      route left reachable
- [ ] Resize to mobile width and confirm the board still scrolls/works,
      and dragging still works with touch (dnd-kit's `PointerSensor`
      supports touch out of the box)

---

## Extending this later

- **Reordering** batches within a column, or clients within a batch: both
  models already have a `position` field for this; only the UI (drag
  handles for in-column reordering, via `@dnd-kit/sortable`) and a reorder
  endpoint are missing — the `DndContext` is already in place.
- **True private attachments**: upgrade `@vercel/blob` and switch
  `src/lib/storage.ts` to `access: 'private'` + a `get()`-based read.
- **Multiple attachments per client**: would mean splitting
  `linkUrl`/`imageKey`/`documentKey` off `Client` into a separate
  `Attachment` model with a foreign key.
- **"+ Add Client" targeting a stage other than Questionnaire Not
  Received**: currently fixed by design (the brief that introduced this
  wanted a single, predictable intake point); trivial to add a stage
  picker to `AddClientModal.tsx` later if that changes.
