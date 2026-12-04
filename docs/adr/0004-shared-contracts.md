# ADR 0004: Shared Zod contracts package

- Status: accepted
- Date: 2026-12-04

## Context

The web app and the API exchange cases, parties, lock messages and errors. Writing TypeScript interfaces on each side
means two definitions that drift apart, and interfaces alone do not validate anything at runtime.

## Decision

Put Zod schemas in `packages/contracts`, an npm workspace built to ESM with type declarations. Types are inferred from the
schemas (`z.infer`) and never written separately. Both apps depend on the package:

- the API validates request bodies, query strings and socket payloads with the schemas, and builds the error envelope's
  `details` from Zod issues;
- the web client validates every response, so the server and the UI cannot disagree silently;
- business rules shared by both sides live here as functions (`checkShareTotal`) and run in the grid and on the server.

## Consequences

- The package has to be built before the apps (`npm run build:contracts`); `npm run dev`, `npm run verify` and CI do this
  first.
- Validating every response costs a little CPU on the client. For these payload sizes it is negligible, and it turns
  contract drift into a visible `BAD_RESPONSE` error.
- Schemas are written for both runtimes, so nothing browser-only or Node-only belongs in this package.
