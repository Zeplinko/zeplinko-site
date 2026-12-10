#!/usr/bin/env node
/**
 * Validates the content data in src/assets/data against the types in
 * src/app/data/interfaces.ts.
 *
 * Errors (fail the build):
 *   - invalid JSON, a missing or mistyped field, or an unknown field
 *   - a project id that is duplicated or not kebab-case
 *   - an unknown project status
 *   - a latestRelease without maven coordinates, or the reverse
 *   - a release date that is not an ISO date (YYYY-MM-DD)
 *   - a URL that is not https
 *   - a duplicated or malformed steward GitHub handle
 *   - a policy route whose Markdown file is missing, or a Markdown file in
 *     src/assets/policies that no route uses
 *   - a mark drawn inline by LogoComponent whose shapes differ from
 *     src/assets/brand/logo.svg, the single source of the logo
 *
 * Warnings (printed, the build passes):
 *   - an Active project without a websiteUrl
 *
 * With --strict, placeholder text such as "[ONE-LINE DESCRIPTION]" anywhere in
 * the data, templates, component code or Markdown under src/ (specs excluded)
 * is an error too. CI runs strict
 * mode only on PRs into production, so placeholders can sit on staging but
 * never ship.
 *
 * Run automatically as part of `npm run build` (see build.sh) before routes,
 * the sitemap and the Angular build, so invalid data never reaches a page.
 * Run on demand with `npm run validate-content` (add `-- --strict` for strict).
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const DATA_DIR = path.join(SRC_DIR, "assets/data");
const PROJECTS_JSON = path.join(DATA_DIR, "projects.json");
const STEWARDS_JSON = path.join(DATA_DIR, "stewards.json");
const ROUTING_TS = path.join(SRC_DIR, "app/app-routing.module.ts");
const POLICIES_DIR = path.join(SRC_DIR, "assets/policies");
// A policy route's data, e.g. source: '/assets/policies/security.md'
const LOGO_SVG = path.join(SRC_DIR, "assets/brand/logo.svg");
const LOGO_TEMPLATE = path.join(
  SRC_DIR,
  "app/shared/components/logo/logo.component.html",
);
// The attributes that make up the mark's shape, in document order.
const SHAPE_ATTRIBUTE =
  /\b(viewBox|d|cx|cy|r|stroke-width|stroke-linejoin|stroke-linecap|fill-rule)="([^"]*)"/g;
const POLICY_SOURCE = /source:\s*['"]\/assets\/policies\/([^'"]+\.md)['"]/g;

const STATUSES = ["active", "incubating", "attic"];
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const GITHUB_HANDLE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
// "[PLACEHOLDER]" or "[ONE-LINE DESCRIPTION: free text]": an upper-case label
// in square brackets, optionally followed by a colon and any text.
const PLACEHOLDER = /\[[A-Z][A-Z0-9 _-]*(?::[^\]]*)?\]/g;
const STRICT_EXTENSIONS = new Set([".json", ".html", ".md", ".ts"]);

const PROJECT_FIELDS = {
  id: "string",
  name: "string",
  summary: "string",
  tagline: "string",
  status: "string",
  language: "string",
  repoUrl: "string",
  websiteUrl: "string?",
  maven: "object?",
  latestRelease: "object?",
  order: "integer",
};
const MAVEN_FIELDS = { groupId: "string", artifactId: "string" };
const RELEASE_FIELDS = { version: "string", date: "string" };
const STEWARD_FIELDS = { name: "string", github: "string" };

function isPlaceholder(value) {
  return typeof value === "string" && value.match(PLACEHOLDER)?.[0] === value;
}

function readJsonArray(file, errors) {
  const rel = path.relative(ROOT, file);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    errors.push(`${rel}: not valid JSON: ${err.message}`);
    return [];
  }
  if (!Array.isArray(data)) {
    errors.push(`${rel}: must be a JSON array`);
    return [];
  }
  return data;
}

// Checks required/optional fields, their types, and that no unknown field is
// present (a misspelt optional field would otherwise be dropped silently).
// Returns whether the known fields are present and well-typed, so callers can
// go on to check their values; an unknown field is reported but doesn't stop
// those checks.
function checkShape(value, fields, where, errors) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    errors.push(`${where}: must be an object`);
    return false;
  }
  let ok = true;
  for (const [field, spec] of Object.entries(fields)) {
    const optional = spec.endsWith("?");
    const type = spec.replace("?", "");
    const v = value[field];
    if (v === undefined) {
      if (!optional) {
        errors.push(`${where}: missing required field "${field}"`);
        ok = false;
      }
      continue;
    }
    const valid =
      type === "integer"
        ? Number.isInteger(v)
        : type === "object"
          ? v !== null && typeof v === "object" && !Array.isArray(v)
          : typeof v === type && (type !== "string" || v.trim() !== "");
    if (!valid) {
      errors.push(`${where}: "${field}" must be a non-empty ${type}`);
      ok = false;
    }
  }
  for (const field of Object.keys(value)) {
    if (!(field in fields)) {
      errors.push(`${where}: unknown field "${field}"`);
    }
  }
  return ok;
}

function checkHttpsUrl(value, where, errors) {
  let url;
  try {
    url = new URL(value);
  } catch {
    errors.push(`${where}: "${value}" is not a URL`);
    return;
  }
  if (url.protocol !== "https:") {
    errors.push(`${where}: "${value}" must use https`);
  }
}

function checkIsoDate(value, where, errors) {
  const parsed = new Date(`${value}T00:00:00Z`);
  if (
    !ISO_DATE.test(value) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    errors.push(`${where}: "${value}" is not an ISO date (YYYY-MM-DD)`);
  }
}

function validateProjects(errors, warnings) {
  const projects = readJsonArray(PROJECTS_JSON, errors);
  const seen = new Set();

  projects.forEach((p, i) => {
    const where = `projects.json[${i}]${p && p.id ? ` (${p.id})` : ""}`;
    if (!checkShape(p, PROJECT_FIELDS, where, errors)) return;

    if (!KEBAB_CASE.test(p.id)) {
      errors.push(`${where}: id "${p.id}" must be kebab-case`);
    }
    if (seen.has(p.id)) errors.push(`${where}: duplicate id "${p.id}"`);
    seen.add(p.id);

    if (!STATUSES.includes(p.status)) {
      errors.push(
        `${where}: unknown status "${p.status}" (expected ${STATUSES.join(", ")})`,
      );
    }

    checkHttpsUrl(p.repoUrl, `${where} repoUrl`, errors);
    if (p.websiteUrl !== undefined) {
      checkHttpsUrl(p.websiteUrl, `${where} websiteUrl`, errors);
    }

    if ((p.latestRelease === undefined) !== (p.maven === undefined)) {
      errors.push(
        `${where}: "latestRelease" and "maven" must be set together (a release is published to Maven Central)`,
      );
    }
    if (p.maven !== undefined) {
      checkShape(p.maven, MAVEN_FIELDS, `${where} maven`, errors);
    }
    if (
      p.latestRelease !== undefined &&
      checkShape(
        p.latestRelease,
        RELEASE_FIELDS,
        `${where} latestRelease`,
        errors,
      )
    ) {
      checkIsoDate(p.latestRelease.date, `${where} latestRelease.date`, errors);
    }

    if (p.status === "active" && p.websiteUrl === undefined) {
      warnings.push(`${p.id} is Active but has no websiteUrl`);
    }
  });

  return projects.length;
}

function validateStewards(errors) {
  const stewards = readJsonArray(STEWARDS_JSON, errors);
  const seen = new Set();

  stewards.forEach((s, i) => {
    const where = `stewards.json[${i}]`;
    if (!checkShape(s, STEWARD_FIELDS, where, errors)) return;
    // A placeholder handle is allowed outside strict mode.
    if (isPlaceholder(s.github)) return;
    if (!GITHUB_HANDLE.test(s.github)) {
      errors.push(
        `${where}: "${s.github}" is not a GitHub handle (no @, letters, digits and hyphens only)`,
      );
    }
    const key = s.github.toLowerCase();
    if (seen.has(key)) errors.push(`${where}: duplicate handle "${s.github}"`);
    seen.add(key);
  });

  return stewards.length;
}

// Every policy route in app-routing.module.ts must have its Markdown file, and
// every Markdown file in src/assets/policies must belong to a route.
function validatePolicies(errors) {
  const routing = fs.readFileSync(ROUTING_TS, "utf8");
  const used = new Set([...routing.matchAll(POLICY_SOURCE)].map((m) => m[1]));
  const files = new Set(
    fs.existsSync(POLICIES_DIR)
      ? fs.readdirSync(POLICIES_DIR).filter((f) => f.endsWith(".md"))
      : [],
  );
  for (const name of used) {
    if (!files.has(name)) {
      errors.push(
        `app-routing.module.ts: policy source "${name}" has no file in src/assets/policies`,
      );
    }
  }
  for (const name of files) {
    if (!used.has(name)) {
      errors.push(
        `src/assets/policies/${name}: no route uses this file (orphan)`,
      );
    }
  }
  return used.size;
}

function validateBrand(errors) {
  const shape = (file) =>
    [...fs.readFileSync(file, "utf8").matchAll(SHAPE_ATTRIBUTE)]
      .map((m) => `${m[1]}=${m[2]}`)
      .join(" ");
  if (shape(LOGO_TEMPLATE) !== shape(LOGO_SVG)) {
    errors.push(
      `${path.relative(ROOT, LOGO_TEMPLATE)}: the inline mark differs from ${path.relative(ROOT, LOGO_SVG)}; copy its shapes across`,
    );
  }
}

function listFiles(dir, extensions) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listFiles(full, extensions);
      if (entry.name.endsWith(".spec.ts")) return [];
      return extensions.has(path.extname(entry.name)) ? [full] : [];
    })
    .sort();
}

function findPlaceholders(errors) {
  for (const file of listFiles(SRC_DIR, STRICT_EXTENSIONS)) {
    const rel = path.relative(ROOT, file);
    fs.readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, i) => {
        for (const match of line.matchAll(PLACEHOLDER)) {
          errors.push(`${rel}:${i + 1}: placeholder ${match[0]}`);
        }
      });
  }
}

function main() {
  const strict = process.argv.includes("--strict");
  const errors = [];
  const warnings = [];

  const projectCount = validateProjects(errors, warnings);
  const stewardCount = validateStewards(errors);
  const policyCount = validatePolicies(errors);
  validateBrand(errors);
  if (strict) findPlaceholders(errors);

  for (const message of warnings) console.warn(`⚠ ${message}`);
  if (errors.length > 0) {
    for (const message of errors) console.error(`✘ ${message}`);
    console.error(`✘ content: ${errors.length} error(s)`);
    process.exit(1);
  }

  console.log(
    `✓ content${strict ? " (strict)" : ""}: ${projectCount} project(s), ${stewardCount} steward(s), ${policyCount} policy page(s)` +
      (warnings.length ? `, ${warnings.length} warning(s)` : ""),
  );
}

main();
