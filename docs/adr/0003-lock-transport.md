# ADR 0003: Socket.IO leases for record locks

- Status: accepted
- Date: 2026-12-04

## Context

Two people must not edit the same case at the same time. Whoever is editing holds the record; everyone else sees it
read-only and is told who holds it. Locks must be released reliably: closing the tab, losing the network or a crashed
browser must not leave a record locked.

Options considered:

1. **HTTP lock endpoints with polling heartbeats.** Simple and stateless, but other viewers only learn about release when
   they poll, and a heartbeat is a full HTTP request.
2. **Server-Sent Events plus HTTP.** Push for change notifications, but acquire, renew and release still need a second
   channel.
3. **WebSockets (Socket.IO).** One connection for acquire, renew, release and change notifications, with acknowledgements
   and automatic reconnection.
4. **No locks; optimistic concurrency only.** Detects conflicts at save time, after someone has already lost their work.

## Decision

Use Socket.IO on a `/locks` namespace, with leases:

- `lock:acquire` returns a token and an expiry, or `held` with the holder's name. It is re-entrant for the same socket.
- The client sends `lock:renew` every 5 s. A lease expires after 15 s without renewal, and a sweeper removes expired
  leases every second.
- When a socket disconnects, the server releases every lease it held. The client also releases on "Done editing", on
  unmount and on `pagehide`.
- Viewers `lock:watch` a resource and receive `lock:changed` when the holder changes.
- REST writes still require the lock token in `x-lock-token`, and the case `version` still has to match. The socket
  decides who may edit; HTTP enforces it.

## Reasons

- Release is guaranteed by three independent paths (explicit release, disconnect, TTL expiry), so no single failure leaves
  a record locked.
- Push notifications mean the second user's banner clears and their data refetches as soon as the first user leaves.
  The Playwright test for this closes one browser context and asserts the other user can edit.
- Keeping optimistic concurrency on top means a bug in the lock path cannot overwrite newer data.

## Consequences

- Locks live in one process's memory. Several API instances would need a shared store (Redis, with key TTLs as the
  lease) and the Socket.IO Redis adapter for broadcasts.
- A client that reconnects tries to re-acquire its lease; if someone else got it in between, the lock becomes `lost` and
  the banner says so. Unsaved edits cannot then be saved, because the server rejects the stale token.
- Identity is a display name sent in the handshake. Real authentication would bind leases to an authenticated user
  instead of a socket ID plus display name.
