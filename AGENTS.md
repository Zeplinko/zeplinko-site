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

Both outputs are gitignored. The build log says `Prerendered N static routes`. **When adding a new static route, add it to `app-routing.module.ts`, `routes.base.txt`, and `sitemap.base.xml`**; `validate-content` fails the build when the three disagree. Angular also prerenders every route it finds in the router (`discoverRoutes`, on by default), so `routes.base.txt` is mainly the list the check compares against; a route that isn't prerendered at all would get Cloudflare's 404 page. `build-routes.js` also adds `/404`, which `build.sh` publishes as `404.html` after `ng build`, so the log counts one route more than `routes.base.txt` has.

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

GitHub Actions (`.github/workflows/build_pr.yml`) runs on PRs to `staging`/`production`, and to `phase-*` branches so stacked PRs are checked too: `npm ci` → `npm test` → `npm run test-scripts` → `npm run build`, then uploads `dist/zeplinko-site/browser` as the `site` artifact. Node 24.19.0, read from `.nvmrc`. The `build-pr` check is required on both branches. It has read-only permissions and no secrets, since PR code runs in it, and a newer commit cancels a PR's running build.

**Deployment** (Cloudflare Pages project `zeplinko`, with Wrangler pinned through `wranglerVersion`):

- **Previews (`preview.yml`):**
  - Runs on `workflow_run` after "Build PR" succeeds, for a PR into `staging` from this repository.
  - Runs from the workflow file on `staging`, so no PR code runs where the token is. It downloads the PR's `site` artifact and deploys it as `--branch=pr-<number>`, never the Git branch name: a PR from a branch called `production` would otherwise deploy to production.
  - It then creates a GitHub deployment on the PR's head commit pointing at `https://pr-<number>.zeplinko.pages.dev`, so the PR shows a "View deployment" link.
  - Being `workflow_run`, it only works once it's on `staging`, the default branch. Fork PRs get no preview.
- **Staging and production (`deploy.yml`):**
  - Runs on a push to `staging` or `production`, or by hand (Actions › Deploy › Run workflow).
  - A `build` job without secrets (`npm ci`, `--strict` for production, tests, build) uploads the site. A `deploy` job in the `staging` or `production` environment deploys it with `--branch` set to the Git branch: `production` is the project's production branch; `staging` is `staging.zeplinko.pages.dev`.
- **Actions are pinned to full commit SHAs**, with the release in a comment (`actions/checkout@3d3c42e… # v7.0.1`). Update one by resolving the new release's tag to its commit in the action's own repository, then change both the SHA and the comment.
- **Preview hardening:** `preview.yml` checks the PR number and head commit, unpacks the PR's build under `runner.temp` (outside the workspace), and never runs it.
- **Code owners:** `.github/CODEOWNERS` gives the `@Zeplinko/zeplinko-maintainers` team ownership of everything that runs in CI or decides what ships: `.github/`, `build.sh`, `register-git-hooks.sh`, `scripts/`, `angular.json`, `package.json`, `package-lock.json`, `.npmrc` and `src/_headers`. The branch rules require a code owner's approval for them.
- **Secrets:** `CLOUDFLARE_API_TOKEN` (account API token, Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID` live in the environments `cloudflare-preview` and `staging` (deployment branch `staging` only) and `production` (`production` only), not at repository level, where PR workflows could read them.

The repository uses **SHA-256 object IDs** (`git rev-parse --show-object-format` prints `sha256`). `actions/checkout` supports that only from v6.0.3, so the workflows use `actions/checkout@v7`; older versions fail at checkout with `couldn't find remote ref <64-hex id>`. Cloudflare Pages' own Git builds fail the same way, which is why they're paused on the project and deploys run from GitHub Actions.

## Key Details

- **Dependencies:** Use exact versions for direct dependencies and dev dependencies. Keep `package.json` and `package-lock.json` in sync when updating them; `.npmrc` saves exact versions for npm installs.
- **Change detection:** All components use `OnPush`. Keep template-visible async state in signals or explicitly mark the component for checking, and replace object or array inputs when their values change.
- **Dependency injection:** Use constructor injection for class dependencies in components and services. Use `@Inject(...)` for tokens such as `DOCUMENT` and `PLATFORM_ID`. Tests use `TestBed.inject(...)` to retrieve dependencies from the test injector.
- Components use `takeUntilDestroyed()` pattern for RxJS subscription cleanup
- Pre-rendering routes must be kept in sync across `routes.base.txt`, `app-routing.module.ts`, and `sitemap.base.xml`.
- **Content data** lives in `src/assets/data` as flat JSON arrays, typed by `src/app/data/interfaces.ts`:
  - `projects.json` — every project (`Project`): `id` (kebab-case, also its subdomain), `name`, `summary` (1–2 sentences, Home cards), `tagline` (one line, lists), `status` (`active` | `incubating` | `attic`), `language`, `repoUrl`, optional `websiteUrl` (only once the site is live), optional `package` (`registry` and `name`, as that registry writes it, e.g. `Maven Central` and `org.zeplinko:commons-lang-ext`) + `latestRelease` (always together), and `order` within its status.
  - `stewards.json` — foundation stewards (`Steward`): `name` and GitHub `github` handle without `@`.
  - Lists such as latest releases, the Home grid and status counts are derived, never stored. The helpers are in `src/app/shared/utils/projects.ts` (`latestReleases`, `homeProjects`, `byStatusThenOrder`, `projectHref`). A project's name links to its `websiteUrl`, or its repository until the site is live.
- **DataService** (`src/app/shared/services/data.service.ts`) exposes `projects$`, `stewards$` and `projectById(id)`. Each file is fetched once and cached via `shareReplay({ bufferSize: 1, refCount: false })`.
- **Validation:** `scripts/validate-content.js` runs before routes, the sitemap and `ng build`. Errors fail the build: invalid JSON, missing/mistyped/unknown fields, duplicate or non-kebab ids, unknown statuses, `latestRelease` without `package` (or the reverse), non-ISO dates, release versions with a leading `v`, non-https URLs, bad steward handles, policy Markdown links to a page without its trailing slash, and routes that differ between `app-routing.module.ts`, `routes.base.txt` and `sitemap.base.xml`. Its tests are in `scripts/validate-content.test.js` (`npm run test-scripts`). `--strict` also fails on placeholder text like `[ONE-LINE DESCRIPTION]` or `[N]` in `src/**/*.{json,html,md,ts}` (specs excluded); CI runs it only on PRs into `production`.
- **Arrows:** links such as "All projects" end with `<span class="z-arrow" aria-hidden="true"></span>`, an SVG arrow in the text's colour (`styles.scss`). The bundled fonts have no "→" glyph, so `validate-content` rejects that character in templates.
- **Links used on several pages** (Propose a project, the proposal form, the contributing guide) are in `src/app/shared/links.ts`.
- **Test fixtures** (`PROJECT_FIXTURES`, `STEWARD_FIXTURES`) and a `STUB_DATA_SERVICE` are in `src/app/data/test-fixtures.ts`.
- **Focus and keyboard:**
  - After a navigation to another page, `AppComponent` moves focus to `#main-content`, or to the element a `#fragment` names, without scrolling. It leaves focus alone on the first load and when only the query changes (Projects filters and search).
  - The skip link's `href` is the page's own URL plus `#main-content`. A bare `#main-content` would resolve against `<base href="/">` and open Home before the app loads.
  - Nav links are current on their own page only (`paths: 'exact'`).
  - The phone menu closes when focus leaves the header, and the page behind it doesn't scroll while it's open.
  - Focus rings are cobalt, white on the night footer. Elements focused only from code (`tabindex="-1"`) get none.
- **HTTP transfer cache** (auto-enabled via `provideClientHydration()`) embeds the SSG-time fetch responses into pre-rendered HTML, so client hydration needs no second fetch.
- **Policy pages** share `PolicyPageComponent`. Each route's data is `{ title, heading, description, source, updated }`; `source` points at `src/assets/policies/<name>.md`, rendered by ngx-markdown (`<markdown [src]>`) and prerendered via the transfer cache. Update `updated` when a policy changes. `validate-content` fails if a route's Markdown file is missing or a file in `src/assets/policies` has no route.
- **`src/.well-known/security.txt`** (RFC 9116) is copied to `/.well-known/`. Its `Expires` must stay less than a year ahead: renew it before 2027-11-30.
- **ngx-markdown:** the development build externalises the unused `marked-katex-extension` import to work around [ngx-markdown's optional KaTeX import](https://github.com/jfcere/ngx-markdown/issues/681). Links inside `.markdown-body` are underlined so they don't rely on colour alone.
- **Response headers:** `src/_headers` (copied into the build output) sets Cloudflare Pages headers: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` and a same-origin `Content-Security-Policy` on every path, plus `noindex` for `zeplinko.pages.dev`, the Pages project's own address. Previews such as `staging.zeplinko.pages.dev` are `noindex` by default. There is no staging subdomain on zeplinko.org. The hashed build files (`/main-*.js`, `/chunk-*.js`, `/styles-*.css`) get `Cache-Control: public, max-age=31536000, immutable`; nothing else sets `Cache-Control`, because Cloudflare joins the values of two matching rules into conflicting directives. A rule may contain only one `*`. The CSP keeps `'unsafe-inline'` for scripts because Angular's `security.autoCsp` can't be combined with SSR/prerendering. Anything that loads from another origin (analytics, fonts, embeds) needs a CSP change first. The local Express server doesn't apply `_headers`.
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
- **Every URL the app writes ends in a slash too:** router links and the address bar, through `TRAILING_SLASH_URLS` (Angular's `TrailingSlashPathLocationStrategy`, provided in `AppModule`). Links inside Markdown don't go through the router, so write them with the slash, e.g. `[Projects](/projects/)`.
- **Filter state lives in the URL** (`/projects?status=incubating&q=json`), written with `replaceUrl: true` so filtering adds no history entries. The canonical link and `og:url` never carry a query string, so every filtered view shares the page's canonical (`https://zeplinko.org/projects/`), and so do links with tracking parameters; a `#fragment` is kept. Filter and search updates pass `scroll: 'manual'`, so the page doesn't jump to the top. The filter logic is in `src/app/shared/utils/project-filter.ts`.
- **JSON-LD structured data**: `SeoService.setStructuredData(...)` creates a single `<script id="json-ld" type="application/ld+json">` element in the head; only Home sets it. Other routes remove the element, since an empty JSON-LD block is reported by some validators.
- **Default OG image**: `src/assets/og-image.png` (1200×630 PNG), wired into `index.html` and the SeoService default. `npm run build-brand` regenerates it with the brand files.
