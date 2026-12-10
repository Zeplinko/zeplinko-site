#!/usr/bin/env node
/**
 * Regenerates the brand files from the two drawings of the mark:
 * src/assets/brand/logo.svg (24 px and up) and logo-small.svg (below 24 px).
 *
 *   src/assets/brand/favicon.svg           small mark, ink or white to match the browser's theme
 *   src/assets/brand/apple-touch-icon.png  180×180, the mark in white on ink, opaque
 *   src/assets/brand/logo.png              512×512, the Organization JSON-LD logo
 *   src/favicon.ico                        16×16 and 32×32, small mark on an ink tile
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
const SMALL_SVG = path.join(BRAND_DIR, "logo-small.svg");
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
const small = fs.readFileSync(SMALL_SVG, "utf8");
const dataUri = (svg) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
// The marks are drawn in ink only; other colours are swapped in here.
const recolor = (svg, color) => svg.replaceAll(INK, color);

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

/**
 * The mark centred on a size × size square, drawn at `scale` of the side, on
 * `background` with corners rounded by `radius` (a fraction of the side).
 */
function iconHtml(
  size,
  svg,
  { background = "transparent", scale = 1, radius = 0 } = {},
) {
  const mark = Math.round(size * scale);
  return `<!doctype html><html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${background};border-radius:${radius * 100}%">
<img src="${dataUri(svg)}" width="${mark}" height="${mark}" style="display:block"></div></body></html>`;
}

/** The small mark for browser tabs: ink in a light theme, white in a dark one. */
function themedFavicon(svg) {
  return recolor(svg, "currentColor").replace(
    "</title>",
    `</title>\n  <style>svg{color:${INK}}@media (prefers-color-scheme:dark){svg{color:#FFFFFF}}</style>`,
  );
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
<div class="brand"><img src="${dataUri(logo)}" width="96" height="96"><span>Zeplinko</span></div>
<p>A home for open-source libraries that are built to last.</p>
<div class="foot"><span class="sub">The Zeplinko Foundation</span><span class="url">zeplinko.org</span></div>
</body></html>`;
}

function main() {
  if (!fs.existsSync(CHROME)) {
    throw new Error(`Chrome not found at ${CHROME}; set CHROME_BIN`);
  }
  fs.writeFileSync(path.join(BRAND_DIR, "favicon.svg"), themedFavicon(small));

  fs.writeFileSync(
    path.join(BRAND_DIR, "apple-touch-icon.png"),
    // iOS fills transparency with black and rounds the corners itself, so the
    // icon is the white mark on an opaque ink square.
    render(
      "apple-touch-icon",
      iconHtml(180, recolor(logo, "#FFFFFF"), { background: INK, scale: 0.56 }),
      180,
      180,
    ),
  );
  fs.writeFileSync(
    path.join(BRAND_DIR, "logo.png"),
    render("logo", iconHtml(512, logo, { scale: 0.86 }), 512, 512, {
      transparent: true,
    }),
  );

  // The .ico can't follow the browser's theme, so it keeps the ink tile, which
  // shows on light and dark tabs. Chrome stalls on windows this small, so a
  // 512px render is scaled down with macOS's built-in sips instead.
  const tilePng = path.join(work, "favicon-512.png");
  fs.writeFileSync(
    tilePng,
    render(
      "favicon-tile",
      iconHtml(512, recolor(small, "#FFFFFF"), {
        background: INK,
        scale: 0.6,
        radius: 0.22,
      }),
      512,
      512,
      { transparent: true },
    ),
  );
  const ico = toIco(
    [16, 32].map((size) => {
      const out = path.join(work, `favicon-${size}.png`);
      execFileSync(
        "sips",
        ["-z", `${size}`, `${size}`, tilePng, "--out", out],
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
  console.log("✓ brand files written from logo.svg and logo-small.svg");
}

try {
  main();
} catch (err) {
  console.error(`✘ ${err.message}`);
  process.exit(1);
}
