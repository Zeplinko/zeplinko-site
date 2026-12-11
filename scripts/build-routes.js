#!/usr/bin/env node
/**
 * Generates routes.txt for Angular's prerender step from the static routes in
 * routes.base.txt plus any content routes (none yet; News adds its post
 * routes here later), plus the Page not found route.
 *
 * Output:
 *   routes.txt   -- consumed by `prerender.routesFile` in angular.json
 *
 * Run automatically as part of `npm run build` (see build.sh).
 * Run on demand with `npm run build-routes`.
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const BASE_FILE = path.join(ROOT, "routes.base.txt");
const OUT_FILE = path.join(ROOT, "routes.txt");

// Prerendered only so build.sh can publish it as the site's 404.html, which
// Cloudflare Pages serves with a 404 status for any path that has no page.
// It isn't a page of the site, so it has no sitemap entry.
const NOT_FOUND_ROUTE = "/404";

function readBaseRoutes() {
  if (!fs.existsSync(BASE_FILE)) {
    throw new Error(`Base routes file not found: ${BASE_FILE}`);
  }
  return fs
    .readFileSync(BASE_FILE, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

// Routes generated from content data. Empty until a content type with its own
// detail pages (e.g. News posts) exists.
function readContentRoutes() {
  return [];
}

function main() {
  const base = readBaseRoutes();
  const content = readContentRoutes();

  const all = [...base, ...content, NOT_FOUND_ROUTE];
  fs.writeFileSync(OUT_FILE, all.join("\n") + "\n", "utf8");

  console.log(
    `✓ routes.txt: ${all.length} route(s) (${base.length} static + ${content.length} content + the 404 page)`,
  );
}

try {
  main();
} catch (err) {
  console.error(`✘ ${err.message}`);
  process.exit(1);
}
