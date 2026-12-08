import { chromium } from "playwright";

const PRESETS = [
  "Checkerboard",
  "Brick",
  "Chevron",
  "Tumbling Blocks",
  "Graduated",
  "Optical Illusion",
];

const BASE_URL = process.env.URL || "http://localhost:5173/";
const OUT_DIR = process.env.OUT_DIR || "screenshots";

async function main() {
  const { mkdirSync } = await import("fs");
  mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });

  // Collect console errors
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto(BASE_URL);
  await page.waitForSelector("canvas#board");
  await page.waitForTimeout(500);

  for (const preset of PRESETS) {
    await page.selectOption("#controls select", { label: preset });
    await page.waitForTimeout(400);

    const filename = `${OUT_DIR}/${preset.replace(/\s+/g, "-").toLowerCase()}.png`;
    await page.screenshot({ path: filename, fullPage: true });
    console.log(`  ${preset} -> ${filename}`);
  }

  if (errors.length > 0) {
    console.log("\nConsole errors:");
    for (const e of errors) console.log(`  - ${e}`);
  } else {
    console.log("\nAll presets captured, no console errors.");
  }

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
