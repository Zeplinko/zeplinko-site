#!/usr/bin/env node
/**
 * Generates src/sitemap.xml from sitemap.base.xml (static URLs, hand-maintained)
 * plus a <url> entry for each content page (none yet; News adds its posts
 * here later).
 *
 * Output:
 *   src/sitemap.xml   -- bundled into the build via angular.json assets
 *
 * Run automatically as part of `npm run build` (see build.sh).
 * Run on demand with `npm run build-sitemap`.
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const BASE_FILE = path.join(ROOT, "sitemap.base.xml");
const OUT_FILE = path.join(ROOT, "src/sitemap.xml");
const SITE_ORIGIN = "https://zeplinko.org";

// Content pages to add to the sitemap, as { path, lastmod, priority } with
// path like "/news/some-post". Empty until a content type with its own detail
// pages exists.
function readContentEntries() {
  return [];
}

function urlBlock(entry) {
  return [
    "  <url>",
    `    <loc>${SITE_ORIGIN}${entry.path}/</loc>`,
    `    <lastmod>${entry.lastmod}</lastmod>`,
    `    <priority>${entry.priority}</priority>`,
    "  </url>",
  ].join("\n");
}

function main() {
  if (!fs.existsSync(BASE_FILE)) {
    throw new Error(`Base sitemap not found: ${BASE_FILE}`);
  }
  const base = fs.readFileSync(BASE_FILE, "utf8");
  const closeTag = "</urlset>";
  const closeIdx = base.lastIndexOf(closeTag);
  if (closeIdx === -1) {
    throw new Error(`${BASE_FILE} is missing </urlset>`);
  }

  const entries = readContentEntries();
  const blocks = entries.map(urlBlock).join("\n");

  const head = base.slice(0, closeIdx).replace(/\s*$/, "");
  const tail = base.slice(closeIdx);
  const out = blocks ? `${head}\n${blocks}\n${tail}` : `${head}\n${tail}`;

  fs.writeFileSync(OUT_FILE, out, "utf8");
  console.log(`✓ src/sitemap.xml: base + ${entries.length} content entry(ies)`);
}

try {
  main();
} catch (err) {
  console.error(`✘ ${err.message}`);
  process.exit(1);
}
