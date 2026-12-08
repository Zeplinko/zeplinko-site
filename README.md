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

Run `npm run serve:ssr:zeplinko-site` to serve the built application with Express at `http://localhost:4000/`. It serves the prerendered pages and renders any other URL on request. SSR allows the Zeplinko domains and local development hosts. For another hostname, set Angular's `NG_ALLOWED_HOSTS` environment variable to a comma-separated list of allowed hosts.

### Unknown routes and SPA fallback

Production serves the static output on Cloudflare Pages. Preserve its SPA fallback to the root `index.html` so Angular can resolve valid URLs whose prerendered HTML is unavailable.

The final Angular `**` route renders the Page not found component for unmatched URLs and sets `noindex`, which is cleared when navigating to a valid page. This error route is a pattern rather than a published content URL, so it has no entry in the prerender list or sitemap. A root `404.html` would disable Cloudflare's default SPA fallback; deployed HTTP status handling is separate from this application-level error page. See [Cloudflare's serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/#single-page-application-spa-rendering).

### Response headers

`src/_headers` is copied into the build output and applied by Cloudflare Pages. It keeps `staging.zeplinko.org` and `zeplinko-site.pages.dev` out of search results with `X-Robots-Tag: noindex`. The local Express server does not apply it.

## Running unit tests

Run `npm test` to execute the unit tests in headless Chrome via [Karma](https://karma-runner.github.io). Run `npm run test-browser` for interactive tests.

## License

[Apache License 2.0](LICENSE).
