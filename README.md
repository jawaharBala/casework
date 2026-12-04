# casework

A small case-management app whose point is its **frontend architecture**, not its CRUD. Features are thin; most of the
work lives in shared foundations that every feature reuses: a typed editable-grid engine, a record-locking hook backed by
WebSockets, an unsaved-changes guard, a keyboard-shortcut registry, and one data layer with one error shape.

The ideas come from enterprise form-heavy UIs (many editable grids, several people working the same records). This repo is
a from-scratch React implementation of those ideas. It contains no third-party or employer code or data; the seed data is
fictional.

## What exists today

| Area | Status |
| --- | --- |
| `packages/contracts` | Zod schemas for cases, parties, the lock protocol and the API error envelope. Both apps import types and validators from here. |
| `apps/api` (NestJS 12) | Cases and parties REST, in-memory store with seed data, optimistic concurrency, a Socket.IO lock gateway with leases, heartbeats and release on disconnect. |
| `apps/web` (React 19, Vite 8) | Foundations below, plus two features: Cases (list, create, detail) and Parties (editable grid). |
| Tests | Vitest + Testing Library (23 web, 3 contracts, 9 API unit, 6 API e2e over HTTP and real sockets); Playwright e2e (5 tests) with axe WCAG 2.1 A/AA scans. |
| Quality gates | oxlint (with `jsx-a11y`), strict TypeScript, Storybook 11 with the a11y addon, Lighthouse CI, GitHub Actions. |

Not here: authentication (the user is a per-tab display name, settable with `?as=Name`), persistence (the API store resets on
restart), pagination, and deployment. The production bundle is one ~920 kB chunk (~286 kB gzipped); route-level code
splitting has not been done yet.

## Running it

Requires Node 24 and npm 10+. Workspace and TypeScript configuration notes are in
[docs/workspace-setup.md](docs/workspace-setup.md).

```bash
npm ci
npm run dev                 # builds contracts, then API on :3000 and web on :5173
```

Open <http://localhost:5173>. To see locking, open the same case in a second window with `?as=Grace` and press **Edit** in
one of them. Press <kbd>?</kbd> for the shortcut list.

| Task | Command |
| --- | --- |
| Everything CI's first job runs | `npm run verify` |
| Web unit tests | `npm run test --workspace=apps/web` |
| API unit / e2e tests | `npm run test --workspace=apps/api` / `npm run test:e2e --workspace=apps/api` |
| Playwright (build api and web first) | `npm run e2e --workspace=apps/web` |
| Storybook | `npm run storybook --workspace=apps/web` |
| Lighthouse CI (build api and web first) | `npm run lhci` |

Locally, Playwright uses your installed Chrome (`channel: 'chrome'`); CI installs Chromium.

## Architecture

```
packages/contracts        Zod schemas = types + runtime validation, shared by web and api
apps/api
  common/                 ApiException, global error-envelope filter, Zod validation pipe, clock
  locks/                  LockService (leases, TTL, sweeper) + Socket.IO gateway on /locks
  store/                  in-memory CaseStore + seed data
  cases/, parties/        controllers; writes require a lock token and the current version
apps/web/src
  theme/                  design tokens -> MUI theme (light and dark)
  ui/                     primitives: PageHeader, StatusChip, ConfirmDialog, QueryBoundary, DataTable, form fields
  lib/api                 fetch client, ApiError, QueryClient with central error/success handling
  lib/table-form          defineTable + useTableForm + TableFormGrid
  lib/forms               useEntityForm + server-error mapping
  lib/locks               lock client, LockProvider, useRecordLock, LockBanner
  lib/unsaved-changes     useUnsavedChangesBlocker + UnsavedChangesPrompt
  lib/shortcuts           registry, ShortcutProvider, useShortcut, help dialog
  lib/notifications       one snackbar queue fed by the QueryClient
  features/cases          list, create dialog, lock-aware detail layout, details tab
  features/parties        a table definition, two query hooks, one tab
  app/                    providers, shell, routes
```

Dependencies point one way: `features -> lib, ui -> theme, contracts`. Nothing in `lib` or `ui` imports a feature.

### Who owns which state

| State | Owner |
| --- | --- |
| Server data (cases, parties) | TanStack Query, keyed by a per-feature key factory |
| Edits in progress | React Hook Form (forms) or `useTableForm` (grids) |
| Lock status | `useRecordLock`, fed by the socket |
| URL state (search, filters, tab) | React Router search params and routes |
| Ephemeral UI (dialogs) | component state |

There is no global client store. See [ADR 0002](docs/adr/0002-server-state-ownership.md).

### The foundations

**Contracts.** `caseSchema`, `partyFieldsSchema`, `checkShareTotal` and the rest are written once. The API validates
request bodies with them; the web client validates every response with them, so a mismatch becomes a `BAD_RESPONSE`
error instead of a silent `undefined`. The parties share-total rule runs in the grid and again on the server against the
resulting collection, from the same function.

**Error envelope.** Every API failure is `{ error: { code, message, status, details[] } }`. `apiRequest` turns it into an
`ApiError`; the QueryClient shows it once in a snackbar. `VALIDATION_FAILED` details are mapped onto form fields by
`applyServerErrors`.

**`defineTable` / `useTableForm`.** A grid is a definition: row schema, row key, columns (header, editor kind, alignment,
summary), a row factory and an optional collection rule. `useTableForm` turns that into React Hook Form state, a TanStack
Table 9 instance, per-row state (`new`, `modified`, `unchanged`), a live summary row, a collection-level error and a
minimal changeset (`created`, `updated`, `deleted`). Reverting an edit returns the row to `unchanged`. `TableFormGrid`
renders any definition with labelled editors (`"Share %, row 3"`), dirty-row highlighting and a summary footer.

**Record locks.** Editing starts by acquiring a lease over Socket.IO. The client renews it on a heartbeat (5 s; TTL 15 s),
re-acquires after a reconnect, and releases it on "Done editing", unmount and `pagehide`. The server releases every lock a
socket holds when it disconnects and sweeps leases whose heartbeats stopped, so a crashed tab cannot hold a record forever.
Writes are rejected with `LOCK_REQUIRED` unless they carry the lock token, and with `VERSION_CONFLICT` if the version is
stale. Other viewers watch the record's room, see who is editing, and refetch when the lock is released. See
[ADR 0003](docs/adr/0003-lock-transport.md).

**Unsaved changes.** `useUnsavedChangesBlocker(isDirty)` combines React Router's `useBlocker` with `beforeunload`.
`<UnsavedChangesPrompt when={isDirty} />` is the one-line version.

**Shortcuts.** One `keydown` listener and a stack of registrations: the most recently mounted handler for a combo wins,
plain keys are ignored while typing unless a shortcut opts in, and the help dialog (<kbd>?</kbd>) lists whatever is
currently registered. Currently: <kbd>Ctrl</kbd>+<kbd>S</kbd> save, <kbd>Ctrl</kbd>+<kbd>E</kbd> edit or finish,
<kbd>Alt</kbd>+<kbd>N</kbd> add a party, <kbd>N</kbd> new case, <kbd>/</kbd> search.

## Adding a feature in five steps

The Parties feature is 150 lines in three files. A new editable collection under a case (say, fees) follows the same path:

1. **Contract.** Add `feeFieldsSchema`, a changeset schema and any collection rule to `packages/contracts`, then run
   `npm run build:contracts`.
2. **API.** Add a controller that reads with `requireCase` and writes with `requireEditableCase` (lock token and version
   are checked for you). Validate the body with `new ZodValidationPipe(feeChangesetSchema)`.
3. **Table definition.** In `features/fees/fees.table.ts`:

   ```ts
   export const feesTable = defineTable({
     name: 'fees',
     rowSchema: feeDraftSchema,
     rowKey: 'id',
     columns: {
       item: { header: 'Item', editor: { kind: 'text' }, summary: 'count' },
       amount: { header: 'Amount', align: 'right', editor: { kind: 'number', min: 0 }, summary: 'sum' },
     },
     createRow: () => ({ id: undefined, item: '', amount: 0 }),
     collectionRule: checkFeeTotal,
   });
   ```

4. **Data hooks.** A `queryOptions` factory keyed under `caseKeys.detail(caseId)` and a mutation that sends the changeset
   with the `x-lock-token` header.
5. **Tab.** `useTableForm(feesTable, { rows })`, `<TableFormGrid>`, `useReportDirty`, `<UnsavedChangesPrompt>` and a
   `useShortcut` for save; add the route under `cases/:caseId`. Locking, dirty tracking, validation display, summaries,
   notifications and the navigation guard come with it.

## Decisions

- [ADR 0001: MUI over shadcn/ui](docs/adr/0001-mui-over-shadcn.md)
- [ADR 0002: TanStack Query owns server state; no Zustand](docs/adr/0002-server-state-ownership.md)
- [ADR 0003: Socket.IO leases for record locks](docs/adr/0003-lock-transport.md)
- [ADR 0004: Shared Zod contracts package](docs/adr/0004-shared-contracts.md)

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests to `main` and on pushes to `main`, `feat/**` and `chore/**`:

1. **verify**: contracts build and tests, oxlint for both apps, API build, web typecheck and build, API unit and e2e
   tests, web unit tests, Storybook build.
2. **e2e** (after verify): Playwright against the production builds, with axe scans; report uploaded on failure.
3. **lighthouse** (after verify): Lighthouse CI on two pages; accessibility (≥ 0.95) and best practices (≥ 0.9) fail the
   build, performance and SEO warn.

Every step was run locally on Windows before this README was written; the workflow has not yet run on GitHub.
