// Tests for validate-content.js: each test copies the files the validator
// reads into a temporary folder, breaks one thing, and checks that the
// validator reports it. Run with `npm run test-scripts`.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const { validate } = require("./validate-content.js");

const REPO_ROOT = path.resolve(__dirname, "..");
const COPIED = [
  "src/assets/data",
  "src/assets/policies",
  "src/assets/brand/logo.svg",
  "src/app/app-routing.module.ts",
  "src/app/shared/components/logo/logo.component.html",
  "src/app/not-found/not-found.component.html",
  "routes.base.txt",
  "sitemap.base.xml",
];

function copyOfRepo(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "validate-content-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const rel of COPIED) {
    fs.cpSync(path.join(REPO_ROOT, rel), path.join(root, rel), {
      recursive: true,
    });
  }
  return root;
}

function edit(root, rel, change) {
  const file = path.join(root, rel);
  fs.writeFileSync(file, change(fs.readFileSync(file, "utf8")));
}

function editProjects(root, change) {
  const rel = "src/assets/data/projects.json";
  edit(root, rel, (text) => JSON.stringify(change(JSON.parse(text)), null, 2));
}

const errorsFor = (root, strict = false) => validate({ root, strict }).errors;

test("the repository's own content passes, strict included", () => {
  assert.deepEqual(validate({ strict: true }).errors, []);
});

test("an untouched copy passes", (t) => {
  assert.deepEqual(errorsFor(copyOfRepo(t), true), []);
});

test("strict mode finds a placeholder that normal mode allows", (t) => {
  const root = copyOfRepo(t);
  edit(root, "src/assets/policies/security.md", (text) =>
    text.replace("within 5 business days", "within [N] business days"),
  );
  assert.deepEqual(errorsFor(root), []);
  const errors = errorsFor(root, true);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /security\.md:\d+: placeholder \[N\]/);
});

test("a release version with a leading v is an error", (t) => {
  const root = copyOfRepo(t);
  editProjects(root, (projects) => {
    projects[0].latestRelease.version = "v1.3.2";
    return projects;
  });
  assert.match(errorsFor(root).join("\n"), /"v1\.3\.2" must be a version/);
});

test("a beta version is allowed", (t) => {
  const root = copyOfRepo(t);
  editProjects(root, (projects) => {
    projects[0].latestRelease.version = "1.4.0-BETA1";
    return projects;
  });
  assert.deepEqual(errorsFor(root), []);
});

test("an unknown project field is an error", (t) => {
  const root = copyOfRepo(t);
  editProjects(root, (projects) => {
    projects[0].webiste = "https://example.com";
    return projects;
  });
  assert.match(errorsFor(root).join("\n"), /unknown field "webiste"/);
});

test("a route missing from the sitemap is an error", (t) => {
  const root = copyOfRepo(t);
  edit(root, "sitemap.base.xml", (text) =>
    text.replace(
      /<url>\s*<loc>https:\/\/zeplinko\.org\/privacy\/<\/loc>[\s\S]*?<\/url>/,
      "",
    ),
  );
  assert.match(
    errorsFor(root).join("\n"),
    /sitemap\.base\.xml: missing "\/privacy"/,
  );
});

test("a route missing from routes.base.txt is an error", (t) => {
  const root = copyOfRepo(t);
  edit(root, "routes.base.txt", (text) => text.replace("/privacy\n", ""));
  assert.match(
    errorsFor(root).join("\n"),
    /routes\.base\.txt: missing "\/privacy"/,
  );
});

test("a sitemap page without a route is an error", (t) => {
  const root = copyOfRepo(t);
  edit(root, "sitemap.base.xml", (text) =>
    text.replace(
      "</urlset>",
      "  <url>\n    <loc>https://zeplinko.org/news/</loc>\n  </url>\n</urlset>",
    ),
  );
  assert.match(
    errorsFor(root).join("\n"),
    /app-routing\.module\.ts: missing "\/news"/,
  );
});

test("a Markdown link to a page without its trailing slash is an error", (t) => {
  const root = copyOfRepo(t);
  edit(root, "src/assets/policies/security.md", (text) =>
    text.replace("[Projects](/projects/)", "[Projects](/projects)"),
  );
  assert.match(
    errorsFor(root).join("\n"),
    /security\.md:\d+: link "\/projects" needs a trailing slash/,
  );
});

test("a Markdown file no route uses is an orphan", (t) => {
  const root = copyOfRepo(t);
  fs.writeFileSync(
    path.join(root, "src/assets/policies/terms.md"),
    "# Terms\n",
  );
  assert.match(
    errorsFor(root).join("\n"),
    /terms\.md: no route uses this file/,
  );
});

test("an inline logo that drifts from logo.svg is an error", (t) => {
  const root = copyOfRepo(t);
  edit(root, "src/app/shared/components/logo/logo.component.html", (text) =>
    text.replace(/stroke-width="([^"]*)"/, 'stroke-width="99"'),
  );
  assert.match(errorsFor(root).join("\n"), /the inline mark differs/);
});

test("a text arrow in a template is an error", (t) => {
  const root = copyOfRepo(t);
  edit(root, "src/app/not-found/not-found.component.html", (text) =>
    text.replace('<span class="z-arrow" aria-hidden="true"></span', " →<span"),
  );
  assert.match(
    errorsFor(root).join("\n"),
    /not-found\.component\.html:\d+: "→" has no glyph/,
  );
});
