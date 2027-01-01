#!/usr/bin/env node
/**
 * Visual regression check for the locked elainaprice.com design.
 *
 * Serves the local site, captures 390px and 1280px screenshots of every
 * locked view, and diffs them against design-lock/baseline/.
 *
 *   npm run check              compare against the baseline
 *   npm run baseline           refresh the baseline from the current tree
 */

import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const BASELINE_DIR = join(__dirname, "baseline");
const DIFF_DIR = join(__dirname, "diff");
const UPDATE = process.argv.includes("--update");

const WIDTHS = [390, 1280];
const VIEWPORT_HEIGHT = { 390: 844, 1280: 800 };

// Pixelmatch color distance. 0.2 ignores minor antialiasing noise.
const PIXEL_THRESHOLD = 0.2;
// Allow a small share of pixels to differ (fonts, image decode) while
// still catching layout, spacing, and copy-structure drift.
const MAX_DIFF_RATIO = 0.01;

const VIEWS = [
  { name: "home", path: "/" },
  { name: "expertise", path: "/#page-overview" },
  { name: "testimonials", path: "/#page-testimonials" },
  { name: "portfolio", path: "/#page-portfolio" },
  { name: "blog", path: "/#page-blog" },
  { name: "connect", path: "/#page-connect" },
  { name: "blog-post", path: "/#blog-24" },
  { name: "cv", path: "/cv/" },
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function startStaticServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const filePath = resolve(ROOT, "." + pathname);
    if (!filePath.startsWith(ROOT) || !existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[extname(filePath).toLowerCase()] || "application/octet-stream" });
    createReadStream(filePath).pipe(res);
  });

  return new Promise((resolveServer) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolveServer({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

async function waitForPage(page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const images = Array.from(document.images);
    await Promise.all(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolveImg) => {
              img.addEventListener("load", resolveImg, { once: true });
              img.addEventListener("error", resolveImg, { once: true });
            }),
      ),
    );
  });
}

async function preparePage(page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        transition: none !important;
        animation: none !important;
        caret-color: transparent !important;
      }
      html { scroll-behavior: auto !important; }
    `,
  });
  await waitForPage(page);
}

async function captureView(page, origin, view, width) {
  const height = VIEWPORT_HEIGHT[width];
  await page.setViewportSize({ width, height });
  // Hash-only changes do not reload the document, so leave the page first.
  await page.goto("about:blank");
  await page.goto(`${origin}${view.path}`, {
    waitUntil: "domcontentloaded",
  });
  await preparePage(page);

  if (view.name === "home" || view.name === "cv") {
    return page.screenshot({ fullPage: true, type: "png", animations: "disabled" });
  }

  await page.waitForSelector(".subpage.open", { state: "attached", timeout: 10000 });
  await waitForPage(page);

  // Subpages are position:fixed overlays. Hide the home landing for the
  // capture and let the open panel flow at full content height so the
  // screenshot is the locked view, including the cloned footer.
  await page.evaluate(() => {
    const landing = document.querySelector("main.landing");
    if (landing) landing.style.display = "none";
    document.querySelectorAll(".subpage").forEach((el) => {
      if (!el.classList.contains("open")) el.style.display = "none";
    });
    const overlay = document.querySelector(".subpage.open");
    if (!overlay) return;
    overlay.style.position = "relative";
    overlay.style.inset = "auto";
    overlay.style.display = "block";
    overlay.style.height = "auto";
    overlay.style.minHeight = "100vh";
    overlay.style.overflow = "visible";
    document.body.style.overflow = "visible";
    document.body.style.height = "auto";
    document.documentElement.style.height = "auto";
  });
  await waitForPage(page);

  return page.screenshot({ fullPage: true, type: "png", animations: "disabled" });
}

function readPng(path) {
  return PNG.sync.read(readFileSync(path));
}

function comparePng(actualBuf, baselinePath, diffPath) {
  const actual = PNG.sync.read(actualBuf);
  const baseline = readPng(baselinePath);

  if (actual.width !== baseline.width || actual.height !== baseline.height) {
    return {
      ok: false,
      reason: `size ${actual.width}x${actual.height} != baseline ${baseline.width}x${baseline.height}`,
    };
  }

  const diff = new PNG({ width: actual.width, height: actual.height });
  const mismatched = pixelmatch(actual.data, baseline.data, diff.data, actual.width, actual.height, {
    threshold: PIXEL_THRESHOLD,
    includeAA: false,
  });
  const total = actual.width * actual.height;
  const ratio = mismatched / total;

  if (ratio > MAX_DIFF_RATIO) {
    mkdirSync(dirname(diffPath), { recursive: true });
    writeFileSync(diffPath, PNG.sync.write(diff));
    return {
      ok: false,
      reason: `${mismatched} pixels differ (${(ratio * 100).toFixed(3)}% > ${(MAX_DIFF_RATIO * 100).toFixed(2)}%)`,
    };
  }

  return { ok: true, mismatched, ratio };
}

async function main() {
  mkdirSync(BASELINE_DIR, { recursive: true });
  if (!UPDATE && existsSync(DIFF_DIR)) rmSync(DIFF_DIR, { recursive: true, force: true });

  const { server, origin } = await startStaticServer();
  const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
  const context = await browser.newContext({
    baseURL: origin,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  const page = await context.newPage();

  const failures = [];
  let captured = 0;

  try {
    for (const view of VIEWS) {
      for (const width of WIDTHS) {
        const fileName = `${view.name}-${width}.png`;
        const baselinePath = join(BASELINE_DIR, fileName);
        const shot = await captureView(page, origin, view, width);
        captured += 1;

        if (UPDATE) {
          writeFileSync(baselinePath, shot);
          console.log(`wrote baseline ${fileName}`);
          continue;
        }

        if (!existsSync(baselinePath)) {
          failures.push(`${fileName}: missing baseline`);
          continue;
        }

        const result = comparePng(shot, baselinePath, join(DIFF_DIR, fileName));
        if (result.ok) {
          console.log(`ok  ${fileName}`);
        } else {
          const actualPath = join(DIFF_DIR, fileName.replace(/\.png$/, ".actual.png"));
          mkdirSync(DIFF_DIR, { recursive: true });
          writeFileSync(actualPath, shot);
          failures.push(`${fileName}: ${result.reason}`);
          console.error(`FAIL ${fileName}: ${result.reason}`);
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (UPDATE) {
    console.log(`Updated ${captured} baseline screenshots in ${BASELINE_DIR}`);
    return;
  }

  if (failures.length) {
    console.error(`\nDesign lock check failed (${failures.length}):`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }

  console.log(`\nDesign lock check passed (${captured} screenshots).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
