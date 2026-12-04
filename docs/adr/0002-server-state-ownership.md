# ADR 0002: TanStack Query owns server state; no Zustand

- Status: accepted
- Date: 2026-12-04

## Context

Every piece of state in this app falls into one of these groups:

- server data (cases, parties, a case's version);
- edits in progress that have not been saved;
- the record lock (held, denied, lost, who holds it);
- URL state (search text, status filter, which tab is open);
- ephemeral UI (is a dialog open).

A global client store such as Zustand or Redux is a common default. The question was whether this app needs one.

## Decision

- **TanStack Query** owns server data. Each feature has a key factory (`caseKeys`, `partyKeys`) and `queryOptions`
  factories; mutations update or invalidate those keys. Errors and success messages are handled once in the
  `QueryCache` and `MutationCache`.
- **React Hook Form** owns edits in progress, through `useEntityForm` for single records and `useTableForm` for grids. The
  form's default values come from the query data, and dirty state is derived by comparing against them.
- **`useRecordLock`** owns lock state, fed by the socket.
- **The router** owns URL state.
- **Component state** owns ephemeral UI.
- **No Zustand.** Nothing is left over that needs a global client store.

## Reasons

- Copying server data into a client store creates two sources of truth and a synchronisation problem (invalidation,
  refetch on lock release, version bumps after saving parties). Query already does caching, deduplication, refetching and
  error state.
- Keeping edits in the form library makes "dirty" a derived value (current versus baseline) rather than a flag someone has
  to remember to set. Reverting an edit makes the row clean again, which a hand-maintained flag usually gets wrong.
- Cross-cutting services that are not state (the shortcut registry, the notification queue, the lock client) are small
  external stores read with `useSyncExternalStore`, or plain objects passed through context. They do not need a store
  library.

## Consequences

- Cross-tab coordination ("Done editing" asks before discarding unsaved work in any tab) uses an explicit
  `reportDirty(section, dirty)` callback through the case layout's outlet context, not a shared store.
- If the app later grows real client-only state shared across distant parts of the tree (for example, a multi-step
  wizard draft that survives navigation), Zustand would be the first choice for that slice only.
