#!/usr/bin/env node
/**
 * Validates the content data in src/assets/data.
 *
 * For now it only checks that every .json file parses. The schema and
 * cross-file rules for projects and stewards are added with the content model.
 *
 * Run automatically as part of `npm run build` (see build.sh) before routes,
 * the sitemap and the Angular build, so invalid data never reaches a page.
 * Run on demand with `npm run validate-content`.
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "src/assets/data");

function listJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listJsonFiles(full);
      return entry.name.endsWith(".json") ? [full] : [];
    })
    .sort();
}

function main() {
  const files = listJsonFiles(DATA_DIR);
  const errors = [];

  for (const file of files) {
    try {
      JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
      errors.push(
        `${path.relative(ROOT, file)}: not valid JSON: ${err.message}`,
      );
    }
  }

  if (errors.length > 0) {
    for (const message of errors) console.error(`✘ ${message}`);
    process.exit(1);
  }

  console.log(`✓ content: ${files.length} data file(s) valid`);
}

main();
