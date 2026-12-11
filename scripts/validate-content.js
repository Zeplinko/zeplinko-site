#!/usr/bin/env node
/**
 * Validates the content data in src/assets/data against the types in
 * src/app/data/interfaces.ts.
 *
 * Errors (fail the build):
 *   - invalid JSON, a missing or mistyped field, or an unknown field
 *   - a project id that is duplicated or not kebab-case
 *   - an unknown project status
 *   - a latestRelease without a package, or the reverse
 *   - a release date that is not an ISO date (YYYY-MM-DD)
 *   - a URL that is not https
 *   - a duplicated or malformed steward GitHub handle
 *   - a release version that isn't a plain version such as 1.3.2 or
 *     1.3.2-BETA1 (no leading "v": the pages add it where they show one)
 *   - a policy route whose Markdown file is missing, or a Markdown file in
 *     src/assets/policies that no route uses
 *   - a link inside a policy's Markdown to a page of this site without its
 *     trailing slash (Markdown links don't go through the router)
 *   - a route in app-routing.module.ts that is missing from routes.base.txt or
 *     sitemap.base.xml, or the reverse
 *   - a mark drawn inline by LogoComponent whose shapes differ from
 *     src/assets/brand/logo.svg, the single source of the logo
 *   - a "→" character in a template: the bundled fonts have no such glyph, so
 *     links use <span class="z-arrow" aria-hidden="true"></span> instead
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
 * `validate({ root, strict })` is exported for scripts/validate-content.test.js.
 */

const fs = require("node:fs");
const path = require("node:path");

const REPO_ROOT = path.resolve(__dirname, "..");

// Every file the checks read, under a repository root (a copy in the tests).
function pathsFor(root) {
  const src = path.join(root, "src");
  return {
    root,
    src,
    projects: path.join(src, "assets/data/projects.json"),
    stewards: path.join(src, "assets/data/stewards.json"),
    routing: path.join(src, "app/app-routing.module.ts"),
    policies: path.join(src, "assets/policies"),
    logoSvg: path.join(src, "assets/brand/logo.svg"),
    logoTemplate: path.join(
      src,
      "app/shared/components/logo/logo.component.html",
    ),
    routesBase: path.join(root, "routes.base.txt"),
    sitemapBase: path.join(root, "sitemap.base.xml"),
  };
}
// The attributes that make up the mark's shape, in document order.
const SHAPE_ATTRIBUTE =
  /\b(viewBox|d|cx|cy|r|stroke-width|stroke-linejoin|stroke-linecap|fill-rule)="([^"]*)"/g;
// A policy route's data, e.g. source: '/assets/policies/security.md'
const POLICY_SOURCE = /source:\s*['"]\/assets\/policies\/([^'"]+\.md)['"]/g;
// A route's path in app-routing.module.ts, e.g. path: 'projects'
const ROUTE_PATH = /\bpath:\s*'([^']*)'/g;
const SITEMAP_LOC = /<loc>https:\/\/zeplinko\.org(\/[^<]*)<\/loc>/g;
// A Markdown link to a page of this site: [text](/projects) or (/a/#b)
const MARKDOWN_SITE_LINK = /\]\((\/[^)\s]*)\)/g;
const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z][0-9A-Za-z.-]*)?$/;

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
  package: "object?",
  latestRelease: "object?",
  order: "integer",
};
const PACKAGE_FIELDS = { registry: "string", name: "string" };
const RELEASE_FIELDS = { version: "string", date: "string" };
const STEWARD_FIELDS = { name: "string", github: "string" };

function isPlaceholder(value) {
  return typeof value === "string" && value.match(PLACEHOLDER)?.[0] === value;
}

function readJsonArray(file, root, errors) {
  const rel = path.relative(root, file);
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

function validateProjects(p, errors) {
  const projects = readJsonArray(p.projects, p.root, errors);
  const seen = new Set();

  projects.forEach((project, i) => {
    const where = `projects.json[${i}]${project && project.id ? ` (${project.id})` : ""}`;
    if (!checkShape(project, PROJECT_FIELDS, where, errors)) return;

    if (!KEBAB_CASE.test(project.id)) {
      errors.push(`${where}: id "${project.id}" must be kebab-case`);
    }
    if (seen.has(project.id)) {
      errors.push(`${where}: duplicate id "${project.id}"`);
    }
    seen.add(project.id);

    if (!STATUSES.includes(project.status)) {
      errors.push(
        `${where}: unknown status "${project.status}" (expected ${STATUSES.join(", ")})`,
      );
    }

    checkHttpsUrl(project.repoUrl, `${where} repoUrl`, errors);
    if (project.websiteUrl !== undefined) {
      checkHttpsUrl(project.websiteUrl, `${where} websiteUrl`, errors);
    }

    if (
      (project.latestRelease === undefined) !==
      (project.package === undefined)
    ) {
      errors.push(
        `${where}: "latestRelease" and "package" must be set together (a release is published to a package registry)`,
      );
    }
    if (project.package !== undefined) {
      checkShape(project.package, PACKAGE_FIELDS, `${where} package`, errors);
    }
    if (
      project.latestRelease !== undefined &&
      checkShape(
        project.latestRelease,
        RELEASE_FIELDS,
        `${where} latestRelease`,
        errors,
      )
    ) {
      checkIsoDate(
        project.latestRelease.date,
        `${where} latestRelease.date`,
        errors,
      );
      if (!VERSION.test(project.latestRelease.version)) {
        errors.push(
          `${where} latestRelease.version: "${project.latestRelease.version}" must be a version such as 1.3.2 or 1.3.2-BETA1, without a leading "v"`,
        );
      }
    }
  });

  return projects.length;
}

function validateStewards(p, errors) {
  const stewards = readJsonArray(p.stewards, p.root, errors);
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
function validatePolicies(p, errors) {
  const routing = fs.readFileSync(p.routing, "utf8");
  const used = new Set([...routing.matchAll(POLICY_SOURCE)].map((m) => m[1]));
  const files = new Set(
    fs.existsSync(p.policies)
      ? fs.readdirSync(p.policies).filter((f) => f.endsWith(".md"))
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
    // Links to this site's pages must carry the trailing slash the pages are
    // served at; a link to a file (security.txt) is left alone.
    const lines = fs
      .readFileSync(path.join(p.policies, name), "utf8")
      .split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const match of line.matchAll(MARKDOWN_SITE_LINK)) {
        const target = match[1].split(/[?#]/)[0];
        const isFile = path.extname(target) !== "";
        if (!isFile && !target.endsWith("/")) {
          errors.push(
            `src/assets/policies/${name}:${i + 1}: link "${match[1]}" needs a trailing slash ("${target}/")`,
          );
        }
      }
    });
  }
  return used.size;
}

// app-routing.module.ts, routes.base.txt and sitemap.base.xml must list the
// same pages (AGENTS.md). The 404 page is a route pattern, not a page.
function validateRoutes(p, errors) {
  const toPath = (route) => (route === "" ? "/" : `/${route}`);
  const routing = new Set(
    [...fs.readFileSync(p.routing, "utf8").matchAll(ROUTE_PATH)]
      .map((m) => m[1])
      .filter((route) => route !== "**")
      .map(toPath),
  );
  const routesBase = new Set(
    fs
      .readFileSync(p.routesBase, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0),
  );
  const sitemap = new Set(
    [...fs.readFileSync(p.sitemapBase, "utf8").matchAll(SITEMAP_LOC)].map(
      (m) => (m[1] === "/" ? "/" : m[1].replace(/\/$/, "")),
    ),
  );
  const compare = (from, fromName, to, toName) => {
    for (const route of from) {
      if (!to.has(route)) {
        errors.push(`${toName}: missing "${route}", which ${fromName} has`);
      }
    }
  };
  compare(routing, "app-routing.module.ts", routesBase, "routes.base.txt");
  compare(routesBase, "routes.base.txt", routing, "app-routing.module.ts");
  compare(routing, "app-routing.module.ts", sitemap, "sitemap.base.xml");
  compare(sitemap, "sitemap.base.xml", routing, "app-routing.module.ts");
}

function validateBrand(p, errors) {
  const shape = (file) =>
    [...fs.readFileSync(file, "utf8").matchAll(SHAPE_ATTRIBUTE)]
      .map((m) => `${m[1]}=${m[2]}`)
      .join(" ");
  if (shape(p.logoTemplate) !== shape(p.logoSvg)) {
    errors.push(
      `${path.relative(p.root, p.logoTemplate)}: the inline mark differs from ${path.relative(p.root, p.logoSvg)}; copy its shapes across`,
    );
  }
}

// The bundled fonts have no "→" glyph; arrows are drawn by .z-arrow instead.
function validateArrows(p, errors) {
  for (const file of listFiles(path.join(p.src, "app"), new Set([".html"]))) {
    const rel = path.relative(p.root, file);
    fs.readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (line.includes("→")) {
          errors.push(
            `${rel}:${i + 1}: "→" has no glyph in the site's fonts; use <span class="z-arrow" aria-hidden="true"></span>`,
          );
        }
      });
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

function findPlaceholders(p, errors) {
  for (const file of listFiles(p.src, STRICT_EXTENSIONS)) {
    const rel = path.relative(p.root, file);
    fs.readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, i) => {
        for (const match of line.matchAll(PLACEHOLDER)) {
          errors.push(`${rel}:${i + 1}: placeholder ${match[0]}`);
        }
      });
  }
}

/** Runs every check on the repository at `root`; returns the errors. */
function validate({ root = REPO_ROOT, strict = false } = {}) {
  const p = pathsFor(root);
  const errors = [];
  const counts = {
    projects: validateProjects(p, errors),
    stewards: validateStewards(p, errors),
    policies: validatePolicies(p, errors),
  };
  validateRoutes(p, errors);
  validateBrand(p, errors);
  validateArrows(p, errors);
  if (strict) findPlaceholders(p, errors);
  return { errors, counts };
}

function main() {
  const strict = process.argv.includes("--strict");
  const { errors, counts } = validate({ strict });

  if (errors.length > 0) {
    for (const message of errors) console.error(`✘ ${message}`);
    console.error(`✘ content: ${errors.length} error(s)`);
    process.exit(1);
  }

  console.log(
    `✓ content${strict ? " (strict)" : ""}: ${counts.projects} project(s), ${counts.stewards} steward(s), ${counts.policies} policy page(s)`,
  );
}

module.exports = { validate };

if (require.main === module) main();
