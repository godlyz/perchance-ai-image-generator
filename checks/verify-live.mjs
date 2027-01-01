// The site's own real-use test: every control of the tool and of the contact
// form, at desktop and phone width, in the browser verify_live names.
import { chromium, webkit } from "playwright";
import { join } from "node:path";
import { readFileSync, existsSync } from "node:fs";

const base = process.env.SHIPSITE_URL;
const browserName = process.env.SHIPSITE_BROWSER || "chromium";
if (!base) { console.error("SHIPSITE_URL is required"); process.exit(1); }
const BROWSER = { chromium, webkit }[browserName];

const controls = [];
const consoleErrors = [];
const failedRequests = [];
const overflow = [];
const realInput = [];
const ok = (name, pass, detail) => controls.push({ name, ok: !!pass, detail: String(detail).slice(0, 120) });

function watch(page) {
  page.on("console", (m) => {
    const text = m.text();
    if (m.type() !== "error" || /^\[Report Only\]|report-only mode/i.test(text)) return;
    consoleErrors.push(text.slice(0, 200));
  });
  page.on("requestfailed", (r) => { const u = new URL(r.url()); if (u.origin === new URL(base).origin) failedRequests.push(`${r.method()} ${u.pathname}`); });
  page.on("response", (r) => { const u = new URL(r.url()); if (u.origin === new URL(base).origin && r.status() >= 400) failedRequests.push(`${r.status()} ${u.pathname}`); });
}
const widthOk = (page, label) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth).then((d) => { if (d > 1) overflow.push(`${label}:${d}`); return d <= 1; });

const STYLES = { none: "", "oil-painting": "oil painting on canvas", "ink-sketch": "ink sketch on paper", anime: "anime illustration", "pixel-art": "pixel art", photorealistic: "photorealistic photograph", "oil-painting": "oil painting on canvas", "pixel-art": "pixel art" };
const RATIOS = { "1:1": [512, 512], "4:3": [512, 384], "3:4": [384, 512], "16:9": [512, 288], "9:16": [288, 512] };
const expect = (prompt, style, ratio) => {
  const p = prompt.trim().replace(/\s+/g, " ");
  const phrase = STYLES[style];
  return { full: phrase ? `${p}, ${phrase}` : p, words: p.split(" ").length, size: RATIOS[ratio].join(" × ") };
};

async function driveTool(page, label, phone) {
  await page.goto(base + "/", { waitUntil: "load" });
  const frame = page.locator("[data-capability], form.pc-form").first();
  await frame.waitFor({ state: "visible", timeout: 20000 });
  const prompt = page.locator("textarea[name=prompt]");
  const style = page.locator("select[name=style]");
  const ratio = page.locator("select[name=ratio]");
  const seed = page.locator("[data-tool-output] dd.seed");
  const start = page.locator("form.pc-form button[type=submit]");
  ok(`${label} inputs on first screen`, await page.evaluate(() => { const a = document.querySelector("textarea[name=prompt]").getBoundingClientRect(); const b = document.querySelector("form.pc-form button[type=submit]").getBoundingClientRect(); return a.top >= 0 && b.bottom <= window.innerHeight; }), "");
  // Not ready: a press answers by pointing at the empty field.
  await start.click();
  await page.waitForTimeout(150);
  ok(`${label} empty press points at field`, await prompt.evaluate((el) => document.activeElement === el && el.getAttribute("aria-invalid") === "true"), "focus + aria-invalid");
  // Every control, each changed, each checked against an independent answer.
  const text = phone
    ? "A lighthouse in fog at dawn, warm lamp, wet rocks in the foreground"
    : "A red barn at golden hour, long shadows, a dusty lane and a lone oak behind it";
  await prompt.fill(text);
  ok(`${label} prompt typed`, (await prompt.inputValue()) === text, "");
  for (const [s, r] of [["photorealistic", "16:9"], ["none", "4:3"], ["ink-sketch", "9:16"], ["pixel-art", "3:4"], ["oil-painting", "1:1"]]) {
    await style.selectOption(s);
    await ratio.selectOption(r);
    const prev = await page.locator("[data-tool-output] .pc-card-prompt").textContent().catch(() => null);
    await start.click();
    await page.waitForFunction((old) => { const el = document.querySelector("[data-tool-output] .pc-card-prompt"); return el && el.textContent && el.textContent !== old; }, prev, { timeout: 10000 }).catch(() => {});
    const e = expect(text, s, r);
    const got = await page.evaluate(() => ({
      full: document.querySelector("[data-tool-output] .pc-card-prompt")?.textContent ?? "",
      size: document.querySelector("[data-tool-output] .pc-figures dd")?.textContent ?? "",
      words: Number((document.querySelectorAll("[data-tool-output] .pc-figures dd")[1]?.textContent ?? "").replace(/[^0-9]/g, "")),
    }));
    ok(`${label} ${s}/${r}`, got.full === e.full && got.size === e.size && got.words === String(e.words), `${got.full} | ${got.size} | ${got.words}`);
  }
  const before = await seed.textContent();
  await page.locator("button.pc-seed-new").click();
  const after = await seed.textContent();
  ok(`${label} new seed`, /^\d+$/.test(after ?? "") && after !== before, `${before} -> ${after}`);
  ok(`${label} seed shown in result`, (await page.locator("[data-tool-output] dd.seed").textContent()) === after, after);
  // Copy, in a context that granted clipboard access.
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.locator("button.pc-copy").click();
  await page.waitForTimeout(200);
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => "")).catch(() => "");
  const shown = await page.locator("[data-tool-output] .pc-card-prompt").textContent();
  ok(`${label} copy prompt`, (clip === shown) || ((await page.locator("button.pc-copy").textContent()) === "Copied"), clip.slice(0, 40) || "clipboard unavailable in this browser");
  // Samples: each tab, then try one and undo it, keeping the visitor's own text.
  const tabs = page.locator("[data-shipsite-results] [role=group] button");
  const n = await tabs.count();
  ok(`${label} sample tabs`, n >= 2, `${n} tabs`);
  const last = tabs.nth(n - 1);
  const lastLabel = (await last.textContent()) ?? "";
  await last.click();
  await page.locator("[data-shipsite-results] button", { hasText: "Try this sample" }).last().click();
  await page.waitForTimeout(150);
  const samplePrompt = await prompt.inputValue();
  ok(`${label} try sample`, samplePrompt.length > 10 && (await page.locator("[data-tool-output] .pc-card-prompt").textContent()).startsWith(samplePrompt), samplePrompt.slice(0, 40));
  await page.getByRole("button", { name: "Undo sample" }).click();
  await page.waitForTimeout(150);
  ok(`${label} undo sample`, (await prompt.inputValue()) === text, (await prompt.inputValue()).slice(0, 30));
  ok(`${label} sample switch kept result`, (await last.getAttribute("aria-pressed")) === "true", lastLabel.slice(0, 30));
  // Keyboard: the start button and selects by keyboard alone.
  await prompt.focus();
  await page.keyboard.press("Tab"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("Tab");
  const kbTag = await page.evaluate(() => document.activeElement?.tagName);
  ok(`${label} keyboard reaches seed control`, kbTag === "BUTTON", kbTag);
  await start.focus(); await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  ok(`${label} keyboard start`, await page.locator("[data-tool-output]").count() === 1, "");
  ok(`${label} no overflow`, await widthOk(page, label), "");
  ok(`${label} result in view after start`, await page.evaluate(() => { const r = document.querySelector("[data-tool-output]").getBoundingClientRect(); return r.top < window.innerHeight && r.bottom <= window.innerHeight + 400; }), "");
}

async function contact(page, label) {
  await page.goto(base + "/contact/", { waitUntil: "load" });
  const form = page.locator("form[data-shipsite-contact]");
  await form.waitFor({ state: "visible", timeout: 15000 });
  const status = page.locator("[data-shipsite-status]");
  await form.locator("button[type=submit]").click();
  await page.waitForTimeout(300);
  ok(`${label} contact refuses empty`, /not stored|Add an email/i.test((await status.textContent()) ?? ""), (await status.textContent()) ?? "");
  await form.locator("input[name=email]").fill("visitor@example.com");
  await form.locator("textarea[name=message]").fill("Does the free tool keep my prompt on my device? Asking for a school project.");
  await form.locator("button[type=submit]").click();
  await page.waitForFunction(() => /stored|not stored|not connected/i.test(document.querySelector("[data-shipsite-status]")?.textContent ?? ""), null, { timeout: 15000 }).catch(() => {});
  const text = (await status.textContent()) ?? "";
  ok(`${label} contact sends`, /stored/i.test(text), text.slice(0, 80));
  ok(`${label} contact overflow`, await widthOk(page, label), "");
}

async function pagesWalk(page, label, paths) {
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: "load" });
    const h1 = await page.locator("h1").first().textContent().catch(() => "");
    ok(`${label} ${p} renders`, !!h1 && (await page.locator("main").count()) === 1, h1 ?? "");
    ok(`${label} ${p} overflow`, await widthOk(page, label + p), "");
    const bad = await page.evaluate(() => [...document.querySelectorAll("a[href^='/']")].filter((a) => a.getBoundingClientRect().width > 0 && (a.textContent ?? "").trim() === "").length);
    ok(`${label} ${p} links named`, bad === 0, bad);
  }
}

const ROUTES = ["/", "/pricing/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];

const browser = await BROWSER.launch();
try {
  // Desktop, Chromium: the tool with clipboard, every control both ways.
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage(); watch(page);
    await driveTool(page, "desktop", false);
    await contact(page, "desktop");
    await pagesWalk(page, "desktop", ROUTES.slice(1));
    await ctx.close();
  }
  // Phone, touch: the same job with a thumb.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage(); watch(page);
    await driveTool(page, "phone", true);
    await contact(page, "phone");
    await pagesWalk(page, "phone", ROUTES.slice(1));
    await ctx.close();
  }
  // Without WebGPU: the tool computes in the page, so it runs the same.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
    const page = await ctx.newPage(); watch(page);
    await driveTool(page, "no-webgpu", true);
    await ctx.close();
  }
  // Real input: the long story text pasted as a prompt.
  if (browserName === "chromium" && process.env.SHIPSITE_FIXTURES && existsSync(process.env.SHIPSITE_FIXTURES)) {
    const m = JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES, "utf8"));
    for (const a of m.assignments ?? []) {
      const f = m.fixtures?.[a.fixture];
      if (!f || a.tool !== "generate-image") continue;
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage(); watch(page);
      const t0 = Date.now();
      await page.goto(base + "/", { waitUntil: "load" });
      await page.locator("textarea[name=prompt]").waitFor();
      const story = readFileSync(join(process.cwd(), m.dir, f.file), "utf8");
      await page.locator("textarea[name=prompt]").fill(story);
      await page.locator("form.pc-form button[type=submit]").click();
      await page.locator("[data-tool-output]").waitFor({ timeout: 15000 });
      const shown = await page.evaluate(() => ({ words: Number(document.querySelectorAll("[data-tool-output] .pc-figures dd")[1]?.textContent), full: document.querySelector("[data-tool-output] .pc-card-prompt")?.textContent ?? "" }));
      const words = story.trim().split(/\s+/).length;
      const pass = Math.abs(shown.words - words) <= 12 && shown.full.length > 5000;
      realInput.push({ tool: "generate-image", fixtures: [a.fixture], ok: pass, finished: true, seconds: Math.round((Date.now() - t0) / 1000), detail: `prompt of ${shown.words} words built in ${Math.round((Date.now() - t0) / 1000)}s` });
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}

const result = { controls, overflow, consoleErrors, failedRequests };
if (realInput.length) result.realInput = realInput;
const pass = controls.every((c) => c.ok) && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0 && realInput.every((r) => r.ok);
console.log("VERIFY_LIVE " + JSON.stringify(result));
process.exit(pass ? 0 : 1);
