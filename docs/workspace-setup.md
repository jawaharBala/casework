# Workspace setup

Notes on how the npm workspaces monorepo and its TypeScript configurations are put together. The workspaces now also include `packages/contracts`; see the [README](../README.md) for the current commands and CI.

## Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 24.x | CI runs Node 24; developed on 24.20.0 |
| npm | 10+ | Ships with Node 24 (11.19.0 at time of setup). Workspaces require npm 7+ |
| Git | any recent | |

No global installs are needed. Every tool the project uses (Vite, NestJS CLI,
TypeScript, oxlint, Vitest) is a local dependency installed by `npm ci`.

## Workspace structure

```
casework/
├── .github/
│   └── workflows/
│       └── ci.yml          CI: lint + build on PRs to main
├── apps/
│   ├── web/                React + TypeScript frontend (Vite)
│   │   ├── src/            Application source
│   │   ├── public/         Static assets served as-is
│   │   ├── tsconfig*.json  Frontend TypeScript config (browser/bundler)
│   │   └── package.json    Workspace member manifest
│   └── api/                NestJS backend (TypeScript)
│       ├── src/            Application source
│       ├── test/           End-to-end tests
│       ├── tsconfig.json   Backend TypeScript config (Node, decorators)
│       └── package.json    Workspace member manifest
├── package.json            Root manifest: private, declares workspaces
├── package-lock.json       Single lockfile for the entire repository
└── .gitignore
```

The root `package.json` is private and holds no source of its own. Its
`workspaces: ["apps/*"]` glob tells npm that every directory under `apps/` is a
package in one shared install. Running `npm install` from the root therefore
resolves all members together and maintains **one** root `package-lock.json`.
Individual apps never get their own lockfile or their own install.

Adding a third app later requires no configuration — it joins the workspace
automatically by matching the glob.

### One lockfile does not mean one flat `node_modules`

A single root lockfile records the whole dependency graph, but it does **not**
mean every package ends up in one flat directory. npm hoists a package to the
root `node_modules/` only when doing so is unambiguous. When two dependents
require *incompatible versions* of the same package, npm keeps one copy at the
root and **nests** the other inside the dependent that needs it:

```
node_modules/<pkg>                          the hoisted version
node_modules/<dependent>/node_modules/<pkg>  a conflicting version, nested
```

Nesting is normal and correct — it is how npm lets conflicting requirements
coexist without forcing a single version on everyone. Node's module resolution
walks upward from the importing file, so each package transparently finds the
version it asked for.

How much nesting exists at any moment depends on the current dependency graph,
so it changes as dependencies are added, removed, or updated. Rather than
relying on a remembered layout, inspect it:

```bash
npm ls <package>          # where a package resolves, and at which versions
npm ls <package> --all    # including transitive dependents
```

Two practical consequences:

- **Do not assume a package lives at `node_modules/<name>`.** A build step or
  script that hardcodes that path can break when hoisting changes.
- **Workspace members may have their own `node_modules/`.** Its presence is
  expected and does not indicate a second, competing install — it may hold
  nested dependencies, or merely tooling caches.

## Commands

Run all commands **from the repository root**. The `--workspace=` flag targets a
specific workspace member.

### Shared

| Task | Command |
| --- | --- |
| Install dependencies | `npm ci` |

Use `npm ci` for a clean, reproducible install that honours the lockfile
exactly. Use `npm install` only when you intend to add or update a dependency.

### Frontend (`apps/web`)

| Task | Command |
| --- | --- |
| Start dev server | `npm run dev --workspace=apps/web` |
| Lint | `npm run lint --workspace=apps/web` |
| Production build | `npm run build --workspace=apps/web` |
| Preview a build | `npm run preview --workspace=apps/web` |

Vite serves the frontend at <http://localhost:5173> with hot module replacement.
The build runs `tsc -b` for type checking, then `vite build`, emitting static
assets to `apps/web/dist/` (git-ignored).

### Backend (`apps/api`)

| Task | Command |
| --- | --- |
| Start in watch mode | `npm run start:dev --workspace=apps/api` |
| Start once | `npm run start --workspace=apps/api` |
| Lint | `npm run lint --workspace=apps/api` |
| Build | `npm run build --workspace=apps/api` |
| Unit tests | `npm run test --workspace=apps/api` |
| End-to-end tests | `npm run test:e2e --workspace=apps/api` |

Nest serves the API at <http://localhost:3000>, or on `$PORT` if set. The build
compiles to `apps/api/dist/` (git-ignored).

Both apps default to different ports, so they can run side by side in two
terminals without conflict.

### Linting

Both workspaces use [oxlint](https://oxc.rs) rather than ESLint, each with its
own `.oxlintrc.json`. There is no ESLint configuration in this repository.

## TypeScript configuration

The two apps keep **separate, independent** TypeScript configurations, because
they compile different languages of input for different runtimes.

**`apps/web` — browser, bundled by Vite:**

| Option | Value | Why |
| --- | --- | --- |
| `moduleResolution` | `bundler` | Vite resolves imports, so extensionless paths are fine |
| `jsx` | `react-jsx` | Compiles JSX via the automatic runtime |
| `lib` | `ES2023`, `DOM` | Browser APIs available |
| `noEmit` | `true` | Vite emits the output; `tsc` only type-checks |
| `erasableSyntaxOnly` | `true` | Restricts source to syntax removable by simple erasure |

**`apps/api` — Node, compiled by `tsc` via the Nest CLI:**

| Option | Value | Why |
| --- | --- | --- |
| `moduleResolution` | `nodenext` | Node ESM rules; relative imports need the `.js` extension |
| `experimentalDecorators` | `true` | Enables the decorators Nest is built on |
| `emitDecoratorMetadata` | `true` | Emits parameter types so Nest's injector can resolve them |
| `lib` / `types` | Node, Vitest | No DOM |
| `outDir` | `./dist` | Unlike the frontend, `tsc` genuinely emits JavaScript |

### A concrete conflict: constructor parameter properties

`erasableSyntaxOnly` restricts source to TypeScript that disappears by simply
removing type annotations. **Constructor parameter properties** — the shorthand
that declares and assigns a field from a constructor parameter — do not qualify,
because they generate a real runtime assignment.

That shorthand is exactly how the Nest starter injects a service:

```ts
// apps/api/src/app.controller.ts
constructor(private readonly appService: AppService) {}
```

Compiling `apps/api` under the frontend's `erasableSyntaxOnly: true` fails on
that line:

```
src/app.controller.ts(6,15): error TS1294: This syntax is not allowed when
'erasableSyntaxOnly' is enabled.
```

Worth noting what does *not* fail: the decorators themselves
(`@Controller()`, `@Injectable()`, `@Module()`) compile without complaint. The
restriction is about the parameter-property shorthand, not decorators.

This does not mean the two option sets are fundamentally irreconcilable. The
backend could assign fields in the constructor body instead, and a shared base
config with per-app overrides is a legitimate structure. The separation here is
a deliberate choice: each app declares what it actually needs, without a shared
file that neither fully owns. Consequently there is no root `tsconfig.json`, and
neither app extends the other.
