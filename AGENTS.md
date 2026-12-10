# AGENTS.md

This file provides shared project guidance for coding agents working in this repository. `CLAUDE.md` is a relative symlink to this file.

## Project Overview

Angular 22 website for the Zeplinko open-source foundation at zeplinko.org, with Tailwind CSS 3 and Angular Material. Hosted on Cloudflare Pages. Uses **Static Site Generation (SSG)**: every route in `routes.txt` (generated at build time from `routes.base.txt` + content) is pre-rendered into a real `index.html` (output under `dist/zeplinko-site/browser/<route>/index.html`) for SEO, then hydrated client-side. The codebase also includes Express SSR support (`server.ts`); production serves the static pre-rendered output, and the SSR server is used to preview a build locally.

## Commands

- `npm start` — Dev server at localhost:4200
- `npm run build` — Full build (registers git hooks, runs prettier check, validates content, generates `routes.txt` and `src/sitemap.xml`, then `ng build`)
- `npm test` — Run tests headless (Karma + Jasmine, ChromeHeadless, no watch)
- `npm run test-browser` — Run tests in interactive Chrome
- `npx ng test --include='**/not-found/*.spec.ts'` — Run a single component's tests
- `npm run prettier` — Auto-format all files
- `npm run serve:ssr:zeplinko-site` — Serve the built `dist/` output at localhost:4000

## Architecture

**Module structure:** Root `AppModule` declares only `AppComponent`. All page components are **standalone components**.

**Routing:** Defined in `app-routing.module.ts` — `/` (Home), `/projects` (directory), `/foundation` (governance; its section ids `roles`, `lifecycle`, `releases`, `sites`, `security`, `conduct`, `marks` are linked from other pages, so keep them stable) the policy pages `/security`, `/code-of-conduct`, `/privacy`, and the `**` Page not found route. **All routes are lazy-loaded** via `loadComponent` so each page is its own JS chunk. Static routes carry `data: { title, description }` for SEO.

**SSG / Pre-rendering:** `angular.json` configures `prerender: { routesFile: "routes.txt" }`. Both `routes.txt` and `src/sitemap.xml` are **generated at build time** from committed base files:

- `scripts/build-routes.js` → `routes.txt` from `routes.base.txt` (+ content routes, none yet)
- `scripts/build-sitemap.js` → `src/sitemap.xml` from `sitemap.base.xml` (+ content entries, none yet)

Both outputs are gitignored. The build log says `Prerendered N static routes`. **When adding a new static route, add it to `app-routing.module.ts`, `routes.base.txt`, and `sitemap.base.xml`** — otherwise the route works at runtime but isn't pre-rendered or indexed, hurting SEO.

**SSR (local preview only):** `server.ts` runs an Express server using Angular's `CommonEngine`. The SSR module is `app.module.server.ts`. Production hosting on Cloudflare uses the pre-rendered static output, not this server.

**Styling:** Global styles in `src/styles.scss` combine Angular Material theming with Tailwind CSS. Components use Tailwind utility classes.

- **Tokens** live in `tailwind.config.js`: colours `ink`, `paper`, `rule`, `cobalt`, `status-*`, `night`; fonts `serif` (Newsreader), `sans` (Inter), `mono` (JetBrains Mono); `max-w-site` (1200px). The `primary` colour is the CSS variable `--color-primary` (cobalt).
- **Fonts are self-hosted** in `src/assets/fonts` (Latin subset, variable weight, SIL OFL 1.1 with their license files). Inter and Newsreader are preloaded in `index.html`. Never add a third-party font or icon link.
- **Shared classes** in `@layer components` in `styles.scss`: `.z-container`, `.z-eyebrow`, `.z-display` (page H1), `.z-section-title` (H2), `.z-card-title`, `.z-item-title` (H3), `.z-lead`, `.z-btn-primary`, `.z-btn-outline`, `.z-link-arrow`, `.foot-link`. Use them instead of repeating type styles, so component styles stay under the 2 kB budget.
- **Icons** are SVG strings in `src/app/shared/icons.ts`, registered at start-up with `MatIconRegistry.addSvgIconLiteral` and used as `<mat-icon svgIcon="name" />`.
- **Site chrome:** `NavBarComponent` (header; a full-height menu panel below `md`), `FooterComponent` (four columns; a compact two-column link grid on phones), `LogoComponent` (`inverse` for dark backgrounds) and `StatusBadgeComponent` (`status` input).

**Responsive design:** All pages must work on both desktop and mobile. Use Tailwind responsive breakpoints (`sm:`, `md:`, `lg:`, `xl:`) — never build desktop-only layouts.

## Commit Message Format

Enforced by git hook (`.githooks/commit-msg`):

```
<type>: #<issue-id> | <description>
```

Types: `feature`, `fix`, `build`, `refactor`, `performance`, `docs`, `test`, `style`, `setup`

Example: `feature: #14 | Initial project setup`

## Branches and CI

Work branches open PRs into `staging`; `staging` is released to `production` through a PR. Both branches only accept merge commits.

GitHub Actions (`.github/workflows/build_pr.yml`) runs on PRs to `staging`/`production`, and to `phase-*` branches so stacked PRs are checked too: `npm ci` → `npm test` → `npm run build`. Node 24.19.0, read from `.nvmrc`.

The repository uses **SHA-256 object IDs** (`git rev-parse --show-object-format` prints `sha256`). `actions/checkout` supports that only from v6.0.3, so the workflow uses `actions/checkout@v7`; older versions fail at checkout with `couldn't find remote ref <64-hex id>`.

## Key Details

- **Dependencies:** Use exact versions for direct dependencies and dev dependencies. Keep `package.json` and `package-lock.json` in sync when updating them; `.npmrc` saves exact versions for npm installs.
- **Change detection:** All components use `OnPush`. Keep template-visible async state in signals or explicitly mark the component for checking, and replace object or array inputs when their values change.
- **Dependency injection:** Use constructor injection for class dependencies in components and services. Use `@Inject(...)` for tokens such as `DOCUMENT` and `PLATFORM_ID`. Tests use `TestBed.inject(...)` to retrieve dependencies from the test injector.
- Components use `takeUntilDestroyed()` pattern for RxJS subscription cleanup
- Pre-rendering routes must be kept in sync across `routes.base.txt`, `app-routing.module.ts`, and `sitemap.base.xml`.
- **Content data** lives in `src/assets/data` as flat JSON arrays, typed by `src/app/data/interfaces.ts`:
  - `projects.json` — every project (`Project`): `id` (kebab-case, also its subdomain), `name`, `summary` (1–2 sentences, Home cards), `tagline` (one line, lists), `status` (`active` | `incubating` | `attic`), `language`, `repoUrl`, optional `websiteUrl` (only once the site is live), optional `maven` + `latestRelease` (always together), and `order` within its status.
  - `stewards.json` — foundation stewards (`Steward`): `name` and GitHub `github` handle without `@`.
  - Lists such as latest releases, the Home grid and status counts are derived, never stored. The helpers are in `src/app/shared/utils/projects.ts` (`latestReleases`, `homeProjects`, `byStatusThenOrder`, `projectHref`). A project's name links to its `websiteUrl`, or its repository until the site is live.
- **DataService** (`src/app/shared/services/data.service.ts`) exposes `projects$`, `stewards$` and `projectById(id)`. Each file is fetched once and cached via `shareReplay({ bufferSize: 1, refCount: false })`.
- **Validation:** `scripts/validate-content.js` runs before routes, the sitemap and `ng build`. Errors fail the build: invalid JSON, missing/mistyped/unknown fields, duplicate or non-kebab ids, unknown statuses, `latestRelease` without `maven` (or the reverse), non-ISO dates, non-https URLs, bad steward handles. An Active project without a `websiteUrl` is a warning. `--strict` also fails on placeholder text like `[ONE-LINE DESCRIPTION]` or `[N]` in `src/**/*.{json,html,md,ts}` (specs excluded); CI runs it only on PRs into `production`.
- **Links used on several pages** (Propose a project, contributing guide, license) are in `src/app/shared/links.ts`.
- **Test fixtures** (`PROJECT_FIXTURES`, `STEWARD_FIXTURES`) and a `STUB_DATA_SERVICE` are in `src/app/data/test-fixtures.ts`.
- **HTTP transfer cache** (auto-enabled via `provideClientHydration()`) embeds the SSG-time fetch responses into pre-rendered HTML, so client hydration needs no second fetch.
- **Policy pages** share `PolicyPageComponent`. Each route's data is `{ title, heading, description, source, updated }`; `source` points at `src/assets/policies/<name>.md`, rendered by ngx-markdown (`<markdown [src]>`) and prerendered via the transfer cache. Update `updated` when a policy changes. `validate-content` fails if a route's Markdown file is missing or a file in `src/assets/policies` has no route.
- **`src/.well-known/security.txt`** (RFC 9116) is copied to `/.well-known/`. Its `Expires` must stay less than a year ahead: renew it before 2027-11-30.
- **ngx-markdown:** the development build externalises the unused `marked-katex-extension` import to work around [ngx-markdown's optional KaTeX import](https://github.com/jfcere/ngx-markdown/issues/681). Links inside `.markdown-body` are underlined so they don't rely on colour alone.
- **Response headers:** `src/_headers` (copied into the build output) sets Cloudflare Pages headers: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` and a same-origin `Content-Security-Policy` on every path, plus `noindex` for `staging.zeplinko.org` and `zeplinko-site.pages.dev` (branch previews are `noindex` by default). The CSP keeps `'unsafe-inline'` for scripts because Angular's `security.autoCsp` can't be combined with SSR/prerendering. Anything that loads from another origin (analytics, fonts, embeds) needs a CSP change first. The local Express server doesn't apply `_headers`.
- **The logo** is the single source for Zeplinko and its project sites. It has two drawings, both ink (`#12161D`) on a 100 × 100 grid:
  - `src/assets/brand/logo.svg`, for 24 px and up: a Z whose line starts at an open ring and ends at a solid dot (a project arrives incubating and settles active). Below 24 px the ring closes up.
  - `src/assets/brand/logo-small.svg`, for under 24 px: heavier, with both ends solid. Browser-tab icons use it.
  - Colours: ink on light backgrounds, white on dark. The mark isn't drawn in other colours.
  - Don't put the mark in a circle, cut or split its line, or pair it with orange or yellow. Similar Zs that do those things already belong to other brands (Zazzle, OpenZeppelin, Z.ai, Zeplin).
- **Brand files** are generated from the two drawings by `npm run build-brand` (headless Chrome + macOS `sips`):
  - `favicon.svg`: the small mark, which switches from ink to white in a dark browser theme
  - `src/favicon.ico` (16 and 32 px): the small mark in white on an ink tile, since an .ico can't follow the theme
  - `apple-touch-icon.png`: the large mark in white on an opaque ink square
  - `logo.png`: the Organization JSON-LD logo
  - the 1200×630 `src/assets/og-image.png`

  The outputs are committed; rerun the script when either drawing changes. `LogoComponent` draws `logo.svg` inline, and `validate-content` fails the build if its shapes drift from the file.

## SEO

- **Per-route metadata**: each static route in `app-routing.module.ts` carries `data: { title, description }`. `AppComponent` listens for `NavigationEnd` and feeds `SeoService` (`src/app/shared/services/seo.service.ts`).
- **Dynamic routes** set their metadata in their own component on `ngOnInit` using `SeoService.setMeta(...)`.
- **Canonical URLs** always end in a slash, matching Cloudflare Pages' trailing-slash redirect and the sitemap.
- **Filter state lives in the URL** (`/projects?status=incubating&q=json`), written with `replaceUrl: true` so filtering adds no history entries. Routes whose query parameters are filters set `data.canonicalIgnoresQuery: true`, so every filtered view shares the page's canonical (`https://zeplinko.org/projects/`). The filter logic is in `src/app/shared/utils/project-filter.ts`.
- **JSON-LD structured data**: a single `<script id="json-ld" type="application/ld+json">` element in `src/index.html` is populated via `SeoService.setStructuredData(...)`. Routes other than `/` clear it.
- **Default OG image**: `src/assets/og-image.png` (1200×630 PNG), wired into `index.html` and the SeoService default. It is added with the brand files before launch.
