/**
 * Capture the bulk validating scan panel and write a GIF.
 * Usage: node scripts/export-bulk-validating-gif.mjs
 *
 * Requires: npm run dev on :8082
 * Opens: /template-mapping/run?mode=bulk&hold=1
 */
import { chromium } from "playwright";
import sharp from "sharp";
import gifenc from "gifenc";
const { GIFEncoder, quantize, applyPalette } = gifenc;
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../exports");
const OUT_FILE = path.join(OUT_DIR, "bulk-validating-scan.gif");
const URL = "http://localhost:8082/template-mapping/run?mode=bulk&hold=1";
const SELECTOR = '[data-export="bulk-validating-scan"]';
const DURATION_MS = 8_000;
const TARGET_FPS = 30;
const FRAME_MS = Math.round(1000 / TARGET_FPS);
const SCALE = 2;
const MAX_WIDTH = 700;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: SCALE,
  });

  console.log("Opening", URL);
  await page.goto(URL, { waitUntil: "networkidle", timeout: 60_000 });
  const panel = page.locator(SELECTOR);
  await panel.waitFor({ state: "visible", timeout: 30_000 });
  await sleep(200);

  console.log(`Capturing for ${DURATION_MS}ms (target ${TARGET_FPS}fps)…`);

  const frames = [];
  const start = Date.now();
  let i = 0;

  while (true) {
    const elapsed = Date.now() - start;
    if (elapsed >= DURATION_MS) break;

    const target = start + i * FRAME_MS;
    const wait = target - Date.now();
    if (wait > 0) await sleep(wait);
    if (Date.now() - start >= DURATION_MS) break;

    const capturedAt = Date.now() - start;
    const png = await panel.screenshot({ type: "png", animations: "allow" });
    const { data, info } = await sharp(png)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    frames.push({ data, width: info.width, height: info.height, capturedAt });
    i += 1;

    if (i % 20 === 0) console.log(`  frame ${i} @ ${capturedAt}ms`);
  }

  await browser.close();

  if (frames.length < 2) throw new Error("Not enough frames captured");
  frames[frames.length - 1].capturedAt = DURATION_MS;

  const { width, height } = frames[0];
  const gif = GIFEncoder();
  for (let f = 0; f < frames.length; f++) {
    const frame = frames[f];
    const nextAt = f < frames.length - 1 ? frames[f + 1].capturedAt : DURATION_MS;
    const delay = Math.max(20, Math.round(nextAt - frame.capturedAt));
    const palette = quantize(frame.data, 256);
    const index = applyPalette(frame.data, palette);
    gif.writeFrame(index, width, height, {
      palette,
      delay,
      dispose: 1,
    });
  }
  gif.finish();

  await fs.writeFile(OUT_FILE, Buffer.from(gif.bytes()));
  const desktop = path.join(process.env.HOME || "", "Desktop", "bulk-validating-scan.gif");
  await fs.copyFile(OUT_FILE, desktop);

  const stat = await fs.stat(OUT_FILE);
  const avgFps = (frames.length / (DURATION_MS / 1000)).toFixed(1);
  console.log(
    `Wrote ${OUT_FILE} (${(stat.size / 1024 / 1024).toFixed(2)} MB, ${width}×${height}, ${frames.length} frames, ~${avgFps} fps, ${(DURATION_MS / 1000).toFixed(1)}s)`,
  );
  console.log(`Also copied to ${desktop}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
