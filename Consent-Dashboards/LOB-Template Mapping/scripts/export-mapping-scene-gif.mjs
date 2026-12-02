/**
 * Capture MappingScene from the local dev server and write a GIF.
 * Usage: node scripts/export-mapping-scene-gif.mjs
 *
 * Samples on a wall-clock timeline for DURATION_MS and stores each frame's
 * real inter-frame delay so playback speed matches the live scene.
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
const OUT_FILE = path.join(OUT_DIR, "mapping-scene.gif");
const URL = "http://localhost:8082/template-mapping/run?mode=ai&hold=1";
const SELECTOR = '[aria-label="Mapping DLT templates to lines of business"]';
const DURATION_MS = 10_000;
/** Target cadence; actual FPS depends on screenshot speed. */
const TARGET_FPS = 30;
const FRAME_MS = Math.round(1000 / TARGET_FPS);
const SCALE = 1.5;
const MAX_WIDTH = Math.round(940 * SCALE);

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
  const scene = page.locator(SELECTOR);
  await scene.waitFor({ state: "visible", timeout: 30_000 });

  console.log(`Capturing for ${DURATION_MS}ms (target ${TARGET_FPS}fps)…`);

  const frames = [];
  const start = Date.now();
  let i = 0;

  while (true) {
    const now = Date.now();
    const elapsed = now - start;
    if (elapsed >= DURATION_MS) break;

    const target = start + i * FRAME_MS;
    const wait = target - Date.now();
    if (wait > 0) await sleep(wait);
    if (Date.now() - start >= DURATION_MS) break;

    const capturedAt = Date.now() - start;
    const png = await scene.screenshot({ type: "png", animations: "allow" });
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

  if (frames.length < 2) {
    throw new Error("Not enough frames captured");
  }

  // Hold the last frame until full duration so the GIF lasts the full scene.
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
  const stat = await fs.stat(OUT_FILE);
  const avgFps = (frames.length / (DURATION_MS / 1000)).toFixed(1);
  console.log(
    `Wrote ${OUT_FILE} (${(stat.size / 1024 / 1024).toFixed(2)} MB, ${width}×${height}, ${frames.length} frames, ~${avgFps} fps avg, 10.0s playback)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
