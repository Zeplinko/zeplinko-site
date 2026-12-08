#!/usr/bin/env node
/**
 * Generates routes.txt for Angular's prerender step from the static routes in
 * routes.base.txt plus any content routes (none yet; News adds its post
 * routes here later).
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

  const all = [...base, ...content];
  fs.writeFileSync(OUT_FILE, all.join("\n") + "\n", "utf8");

  console.log(
    `✓ routes.txt: ${all.length} route(s) (${base.length} static + ${content.length} content)`,
  );
}

try {
  main();
} catch (err) {
  console.error(`✘ ${err.message}`);
  process.exit(1);
}
