# zeplinko-site

The website of the Zeplinko open-source foundation, [zeplinko.org](https://zeplinko.org). Built with Angular 22, Angular Material, and Tailwind CSS 3.

## Setup

Use Node.js 24.19.0 (specified in `.nvmrc`), then install the dependencies:

```sh
nvm use
npm ci
```

Angular 22 requires Node.js `^22.22.3 || ^24.15.0 || >=26.0.0` and TypeScript 6.0. See the [Angular version compatibility guide](https://angular.dev/reference/versions).

Tailwind stays on the latest 3.4 release because the styles use Sass and Angular Material's Sass theming API. Tailwind 4 requires a separate migration to its CSS build workflow.

## Development server

Run `npm start` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

Zone.js is imported only in the browser entry point, `src/main.ts`. Keep it out of the shared build polyfills: loading it during server rendering replaces the dev server's global `Promise` constructor and causes Sass imports to fail on later rebuilds. The server uses Angular's default zoneless change detection, while the browser explicitly enables Zone.js change detection. The test target loads its own Zone.js polyfills.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `npm run build` to validate the content data, generate the routes and sitemap, then build and prerender the project. The build artifacts will be stored in the `dist/` directory.

Run `npm run serve:ssr:zeplinko-site` to serve the built application with Express at `http://localhost:4000/`. It serves the prerendered pages and renders any other URL on request. SSR allows `zeplinko.org` and local development hosts. For another hostname, set Angular's `NG_ALLOWED_HOSTS` environment variable to a comma-separated list of allowed hosts.

### Unknown URLs and the 404 page

Production serves the static output on Cloudflare Pages. The build prerenders the Page not found route at `/404`, and `build.sh` publishes it as `404.html`. Cloudflare Pages serves that file with a 404 status for any path that has no page, so an unknown URL gets the Page not found page and `noindex` before any JavaScript runs. Angular's final `**` route then renders the same component in the browser.

A top-level `404.html` turns off Cloudflare's fallback to the root `index.html` for single-page apps. Every route is prerendered, so no valid URL needs that fallback. A new route must be prerendered too (see `AGENTS.md`), or Cloudflare serves it the 404 page. See [Cloudflare's serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/).

### Response headers

`src/_headers` is copied into the build output and applied by Cloudflare Pages. It keeps the project's own address, `zeplinko.pages.dev`, out of search results with `X-Robots-Tag: noindex`; previews such as `staging.zeplinko.pages.dev` get that header from Cloudflare by default. It also lets browsers cache the build's hashed scripts and styles (`main-*.js`, `chunk-*.js`, `styles-*.css`) for a year; every other file keeps Cloudflare's default and is checked on each visit. The local Express server does not apply it.

### Deployment

Three GitHub Actions workflows build and deploy the site to the Cloudflare Pages project `zeplinko` with Wrangler. Cloudflare's own Git builds stay paused, because they can't clone a SHA-256 repository.

- `build_pr.yml` builds and tests every pull request, with no secrets, and uploads the built site.
- `preview.yml` runs after it, from the copy on `staging`, and deploys that build for a pull request into `staging` at `pr-<number>.zeplinko.pages.dev`, linked from the pull request as a GitHub deployment. No pull request code runs where the Cloudflare token is.
- `deploy.yml` builds every push to `staging` and `production` and deploys it: `staging` to `staging.zeplinko.pages.dev`, `production` as the production deployment. It can also be run from the Actions tab.

The Cloudflare secrets (`CLOUDFLARE_API_TOKEN`, an account API token with Cloudflare Pages: Edit, and `CLOUDFLARE_ACCOUNT_ID`) live in the GitHub environments `cloudflare-preview` and `staging`, which only `staging` may use, and `production`, which only `production` may use.

## Running unit tests

Run `npm test` to execute the unit tests in headless Chrome via [Karma](https://karma-runner.github.io). Run `npm run test-browser` for interactive tests.

## License

[Apache License 2.0](LICENSE).
