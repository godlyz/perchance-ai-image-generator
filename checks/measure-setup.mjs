// The setup the page computes, recomputed independently for several inputs.
import { chromium } from "playwright";

const base = process.env.SHIPSITE_URL;
if (!base) { console.error("SHIPSITE_URL is required"); process.exit(1); }
const STYLES = { none: "", photorealistic: "photorealistic photograph", "ink-sketch": "ink sketch on paper", anime: "anime illustration", "pixel-art": "pixel art", "oil-painting": "oil painting on canvas" };
const RATIOS = { "1:1": [512, 512], "4:3": [512, 384], "3:4": [384, 512], "16:9": [512, 288], "9:16": [288, 512] };
const CASES = [
  ["A red barn at golden hour", "photorealistic", "16:9"],
  ["  a fox   asleep under a pine tree ", "ink-sketch", "1:1"],
  ["A girl with a yellow umbrella waiting at a tram stop in the rain", "anime", "9:16"],
  ["Harbour cranes at night, sodium lamps", "none", "4:3"],
  ["Steaming bowl of ramen seen from above", "pixel-art", "3:4"],
];
const lines = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base + "/", { waitUntil: "load" });
await page.locator("textarea[name=prompt]").waitFor();
for (const [prompt, style, ratio] of CASES) {
  await page.locator("textarea[name=prompt]").fill(prompt);
  await page.locator("select[name=style]").selectOption(style);
  await page.locator("select[name=ratio]").selectOption(ratio);
  const prev = await page.locator("[data-tool-output] .pc-card-prompt").textContent().catch(() => null);
  await page.locator("form.pc-form button[type=submit]").click();
  await page.waitForFunction((old) => { const el = document.querySelector("[data-tool-output] .pc-card-prompt"); return el && el.textContent && el.textContent !== old; }, prev, { timeout: 10000 }).catch(() => {});
  const got = await page.evaluate(() => ({
    full: document.querySelector("[data-tool-output] .pc-card-prompt")?.textContent ?? "",
    size: document.querySelector("[data-tool-output] .pc-figures dd")?.textContent ?? "",
    words: Number(document.querySelectorAll("[data-tool-output] .pc-figures dd")[1]?.textContent ?? -1),
  }));
  const p = prompt.trim().replace(/\s+/g, " ");
  const full = STYLES[style] ? `${p}, ${STYLES[style]}` : p;
  const pass = got.full === full && got.size === RATIOS[ratio].join(" × ") && got.words === p.split(" ").length;
  lines.push({ name: `setup ${style} ${ratio}`, ok: pass, value: got.words, unit: "words", detail: `${got.size}; prompt ${got.full === full ? "matches" : "DIFFERS"}` });
}
await browser.close();
for (const l of lines) console.log("MEASURE " + JSON.stringify(l));
process.exit(lines.every((l) => l.ok) ? 0 : 1);
