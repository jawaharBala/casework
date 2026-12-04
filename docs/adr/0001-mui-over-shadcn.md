# ADR 0001: MUI over shadcn/ui

- Status: accepted
- Date: 2026-12-04

## Context

The app is form- and grid-heavy: text fields with helper text and error states, selects, dialogs, snackbars, tables with
sort labels, tabs. It needs a light and a dark theme from one set of design tokens, and it has to pass WCAG 2.1 AA (checked
by axe in Playwright and by Lighthouse in CI).

The candidates were MUI (a component library with a theme object), shadcn/ui (copy-in components built on Radix or Base UI
primitives and Tailwind), and headless primitives (Base UI) with our own styling.

## Decision

Use MUI, themed from `src/theme/tokens.ts`, and wrap it in a small primitives layer (`src/ui`) so features do not depend
on MUI's API directly for the patterns that repeat (page header, status chip, confirm dialog, query states, form fields,
data table).

## Reasons

- The components this app uses most (outlined inputs with helper and error text, native selects, dialogs with focus
  trapping, snackbars, sortable table headers) exist in MUI with their accessibility wiring done. With shadcn/ui most of
  them are copied in and become code this repo owns and has to maintain.
- One theme object gives both colour schemes and component defaults (`size: 'small'`, no button elevation). Tokens live in
  one file; the theme is a function of the mode.
- The primitives layer keeps the swap cost bounded: replacing MUI would mean rewriting `src/ui`, `TableFormGrid` and the
  app shell, not every feature.

## Consequences

- Bundle size: MUI and Emotion are the biggest part of the ~286 kB gzipped bundle. Code splitting is the next lever.
- Styling is CSS-in-JS (Emotion). shadcn/ui with Tailwind would ship less runtime CSS work.
- Contrast is still our job: axe caught the "open" status chip at 4.36:1 on its tinted background, and the token was
  darkened. The theme does not make a palette accessible by itself.

## When to revisit

If the product moved to a bespoke visual language that fights MUI's defaults, or if bundle size became the binding
constraint, a headless library (Base UI or Radix) plus Tailwind, in the shadcn/ui style, would be the alternative.
