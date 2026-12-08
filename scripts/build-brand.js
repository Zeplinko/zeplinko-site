#!/usr/bin/env node
/**
 * Regenerates the brand files from src/assets/brand/logo.svg (the mark):
 *
 *   src/assets/brand/favicon.svg           the mark as is
 *   src/assets/brand/apple-touch-icon.png  180×180, opaque
 *   src/assets/brand/logo.png              512×512, the Organization JSON-LD logo
 *   src/favicon.ico                        16×16 and 32×32
 *   src/assets/og-image.png                1200×630 link-preview image
 *
 * Renders with headless Chrome (set CHROME_BIN, or it uses the default macOS
 * path) and scales the favicon sizes with macOS's `sips`. Run by hand after
 * changing the logo: `npm run build-brand`. It is not part of `npm run build`,
 * and CI doesn't need it: the outputs are committed.
 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const BRAND_DIR = path.join(ROOT, "src/assets/brand");
const LOGO_SVG = path.join(BRAND_DIR, "logo.svg");
const FONTS_DIR = path.join(ROOT, "src/assets/fonts");
const CHROME =
  process.env.CHROME_BIN ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const INK = "#12161D";
const PAPER = "#F6F7F9";
const INK_2 = "#3D4552";
const COBALT = "#1F4B8F";

const work = fs.mkdtempSync(path.join(os.tmpdir(), "zeplinko-brand-"));
const logo = fs.readFileSync(LOGO_SVG, "utf8");
const logoDataUri = `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`;

/** Screenshots an HTML document at exactly width × height pixels. */
function render(name, html, width, height, { transparent = false } = {}) {
  const htmlFile = path.join(work, `${name}.html`);
  const pngFile = path.join(work, `${name}.png`);
  fs.writeFileSync(htmlFile, html, "utf8");
  console.log(`  rendering ${name} (${width}×${height})`);
  execFileSync(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      `--user-data-dir=${path.join(work, "profile")}`,
      `--window-size=${width},${height}`,
      // Let the fonts finish loading before the screenshot.
      "--virtual-time-budget=3000",
      ...(transparent ? ["--default-background-color=00000000"] : []),
      `--screenshot=${pngFile}`,
      `file://${htmlFile}`,
    ],
    { stdio: "ignore" },
  );
  return fs.readFileSync(pngFile);
}

function iconHtml(size, background = "transparent") {
  return `<!doctype html><html><body style="margin:0;background:${background}">
<img src="${logoDataUri}" width="${size}" height="${size}" style="display:block"></body></html>`;
}

/** Packs PNG images into a .ico file (PNG-in-ICO, supported by every browser). */
function toIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, png } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette colours
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // colour planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += png.length;
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

function ogHtml() {
  const font = (family, file) =>
    `@font-face{font-family:"${family}";src:url("file://${path.join(FONTS_DIR, file)}") format("woff2");font-weight:100 900;font-display:block}`;
  return `<!doctype html><html><head><style>
${font("Newsreader", "newsreader-latin-wght.woff2")}
${font("Inter", "inter-latin-wght.woff2")}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{background:${PAPER};font-family:Inter,sans-serif;color:${INK};box-sizing:border-box;
  padding:88px 96px;display:flex;flex-direction:column;justify-content:space-between;border-top:12px solid ${COBALT}}
.brand{display:flex;align-items:center;gap:28px}
.brand span{font-family:Newsreader,serif;font-weight:600;font-size:92px;letter-spacing:-0.01em}
p{margin:0;font-family:Newsreader,serif;font-weight:500;font-size:56px;line-height:1.12;letter-spacing:-0.015em;max-width:900px}
.url{font-size:30px;font-weight:600;color:${COBALT}}
.sub{font-size:30px;color:${INK_2}}
.foot{display:flex;justify-content:space-between;align-items:baseline}
</style></head><body>
<div class="brand"><img src="${logoDataUri}" width="104" height="104"><span>Zeplinko</span></div>
<p>A home for open-source libraries that are built to last.</p>
<div class="foot"><span class="sub">The Zeplinko Foundation</span><span class="url">zeplinko.org</span></div>
</body></html>`;
}

function main() {
  if (!fs.existsSync(CHROME)) {
    throw new Error(`Chrome not found at ${CHROME}; set CHROME_BIN`);
  }
  fs.copyFileSync(LOGO_SVG, path.join(BRAND_DIR, "favicon.svg"));

  fs.writeFileSync(
    path.join(BRAND_DIR, "apple-touch-icon.png"),
    // iOS fills transparency with black and rounds the corners itself, so the
    // icon is the mark on its own ink colour, edge to edge.
    render("apple-touch-icon", iconHtml(180, INK), 180, 180),
  );
  const logoPng = path.join(BRAND_DIR, "logo.png");
  fs.writeFileSync(
    logoPng,
    render("logo", iconHtml(512), 512, 512, { transparent: true }),
  );

  // Chrome stalls on windows this small, so scale the 512px render down with
  // macOS's built-in sips instead.
  const ico = toIco(
    [16, 32].map((size) => {
      const out = path.join(work, `favicon-${size}.png`);
      execFileSync(
        "sips",
        ["-z", `${size}`, `${size}`, logoPng, "--out", out],
        {
          stdio: "ignore",
        },
      );
      return { size, png: fs.readFileSync(out) };
    }),
  );
  fs.writeFileSync(path.join(ROOT, "src/favicon.ico"), ico);

  fs.writeFileSync(
    path.join(ROOT, "src/assets/og-image.png"),
    render("og-image", ogHtml(), 1200, 630),
  );

  fs.rmSync(work, { recursive: true, force: true });
  console.log("✓ brand files written from src/assets/brand/logo.svg");
}

try {
  main();
} catch (err) {
  console.error(`✘ ${err.message}`);
  process.exit(1);
}
