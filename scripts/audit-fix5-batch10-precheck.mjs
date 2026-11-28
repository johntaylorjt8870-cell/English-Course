#!/usr/bin/env node
/**
 * Fix #5 — Batch 10 PRE/POST-CHECK (read-only measurement + screenshots).
 *
 * يقيس رموز الـChrome المحسوبة فعليًا في Chromium حقيقي للدروس 46/47/48 مقابل
 * الدرس 1 (المرجع) عند 1440×900 و375×812، ويلتقط لقطات قبل/بعد. لا يفشل عند
 * وجود فروق: يقيس ويُبلغ ويكتب JSON + لقطات.
 *
 * تشغيل: npm run build && node scripts/audit-fix5-batch10-precheck.mjs --phase=before
 *        (ثم بعد التعديل والبناء) --phase=after
 * المخرجات (مجلد جديد خاص بالدفعة 10 — لا يمسّ أدلة الدفعات السابقة):
 *   docs/fix5-visual-batch10/precheck-{before,after}.json
 *   docs/fix5-visual-batch10/lesson{1,46,47,48}-{desktop,mobile}-{before,after}.png
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { join, extname, resolve } from "node:path";
import { execSync } from "node:child_process";
import chromium from "@sparticuz/chromium";
import { chromium as playwright } from "playwright-core";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const DIST = join(ROOT, "dist");
const OUT = join(ROOT, "docs", "fix5-visual-batch10");
const BASE_URL = "/English-Course/";
const VIEWPORTS = [
  { name: "desktop-1440x900", short: "desktop", width: 1440, height: 900, desktop: true },
  { name: "mobile-375x812", short: "mobile", width: 375, height: 812, desktop: false },
];
const LESSONS = [1, 46, 47, 48];
const PHASE = (process.argv.find((a) => a.startsWith("--phase=")) ?? "--phase=before").split("=")[1];
if (!["before", "after"].includes(PHASE)) throw new Error("phase يجب أن تكون before أو after");

mkdirSync(OUT, { recursive: true });

// ===== مكتبات النظام (نفس نمط بقية التدقيقات) =====
function ensureBrowserLibs() {
  const dest = join(ROOT, "node_modules", ".runtime-audit-browser");
  const libDir = join(dest, "lib");
  if (!existsSync(libDir) || readdirSync(libDir).length === 0) {
    const tarBr = join(ROOT, "node_modules", "@sparticuz", "chromium", "bin", "al2023.tar.br");
    if (!existsSync(tarBr)) throw new Error("al2023.tar.br غير موجود");
    mkdirSync(dest, { recursive: true });
    execSync(
      `node -e "import fs from 'node:fs'; import {brotliDecompressSync} from 'node:zlib'; fs.writeFileSync('${dest}/al2023.tar', brotliDecompressSync(fs.readFileSync('${tarBr}')))"`,
      { stdio: "inherit" }
    );
    execSync(`tar -xf ${JSON.stringify(join(dest, "al2023.tar"))} -C ${JSON.stringify(dest)}`, { stdio: "inherit" });
    try { unlinkSync(join(dest, "al2023.tar")); } catch { /* ignore */ }
  }
  process.env.LD_LIBRARY_PATH = `${libDir}:${process.env.LD_LIBRARY_PATH ?? ""}`;
  process.env.FONTCONFIG_PATH ??= "/tmp/fonts";
}
ensureBrowserLibs();

// ===== static server =====
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon",
};
const server = createServer((req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    let p = decodeURIComponent(url.pathname);
    if (p.startsWith(BASE_URL)) p = p.slice(BASE_URL.length - 1);
    if (p === "/" || p === "") p = "/index.html";
    const file = join(DIST, p);
    if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end("nf"); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  } catch { res.writeHead(500); res.end(); }
});
await new Promise((r) => server.listen(0, "0.0.0.0", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

// بديل محلي للخطوط المحجوبة بيئيًا — من حزم @fontsource الموجودة أصلًا في lockfile.
// لا يُثبَّت أي اعتماد جديد ولا يُعدَّل package.json / package-lock.json.
const fontFile = (pkg, needle) => {
  try {
    const dir = join(ROOT, "node_modules", "@fontsource", pkg, "files");
    const f = readdirSync(dir).find((n) => n.includes(needle) && n.endsWith(".woff2"));
    return f ? { name: `${pkg}-${f}`, body: readFileSync(join(dir, f)) } : null;
  } catch { return null; }
};
const fonts = new Map();
const addFont = (key, pkg, needle) => { const f = fontFile(pkg, needle); if (f) fonts.set(key, f.body); };
addFont("ar400", "changa", "arabic-400-normal");
addFont("ar700", "changa", "arabic-700-normal");
addFont("latin400", "rubik", "latin-400-normal");
addFont("latin700", "rubik", "latin-700-normal");
const face = (family, key, weight) =>
  fonts.has(key) ? `@font-face{font-family:"${family}";src:url(/__fonts/${key}) format("woff2");font-weight:${weight};font-display:block}` : "";
const FONT_CSS = [
  ...["Tajawal", "Baloo Bhaijaan 2", "Changa", "Almarai", "Doors46Arabic", "Atelier47Arabic", "Deck48Arabic"].flatMap((f) => [face(f, "ar400", "400"), face(f, "ar700", "700")]),
  ...["Rubik", "Fredoka", "Doors46Latin", "Atelier47Latin", "Deck48Latin"].flatMap((f) => [face(f, "latin400", "400"), face(f, "latin700", "700")]),
].join("\n");

async function launchBrowser() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await playwright.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
    } catch (err) {
      if (attempt === 3) throw err;
    }
  }
}

/** يقيس رموز الـChrome المحسوبة فعليًا + مؤشرات بنيوية، دون أي حكم على الصحة. */
async function readSignature(page, isDesktop) {
  await page.mouse.move(1, 1);
  await page.waitForTimeout(230);
  return page.evaluate((desktop) => {
    const cs = (el, prop) => (el ? getComputedStyle(el).getPropertyValue(prop) : null);
    const root = document.querySelector(".lesson-main-scroll")?.closest("div.h-screen") ?? null;
    const main = document.querySelector(".lesson-main-scroll") ?? null;
    const header = document.querySelector("header");
    const menuBtn = header?.querySelector("button[aria-label]") ?? null;
    const track = header?.querySelector(".overflow-hidden.rounded-full") ?? null;
    const trackInner = track?.firstElementChild ?? null;
    const counter = header?.querySelector("span.rounded-lg") ?? null;
    const pill = document.querySelector("[data-lesson-step-nav='true'] > div") ?? document.querySelector("div.pointer-events-auto");
    const nextBtn = pill ? Array.from(pill.querySelectorAll("button")).find((b) => (b.textContent || "").includes("التالي")) : null;
    const prevBtn = pill ? Array.from(pill.querySelectorAll("button")).find((b) => (b.textContent || "").includes("السابق")) : null;
    const divider = pill ? pill.querySelector("span[class*='w-px']") : null;
    const aside = document.querySelector("aside");
    const railBox = aside?.closest("[class*='w-72']") ?? aside?.parentElement ?? null;
    const railHeader = aside?.firstElementChild ?? null;
    const exitBtn = railHeader?.querySelector("button") ?? null;
    const titleEl = railHeader?.querySelector(".font-head") ?? null;
    const nav = aside?.querySelector("nav");
    const activeBtn = nav?.querySelector("button[aria-current='step']") ?? nav?.querySelector("button.bg-slate-900") ?? nav?.querySelector("button") ?? null;
    const allBtns = Array.from(nav?.querySelectorAll("button") ?? []);
    const inactiveBtn = allBtns.find((b) => b !== activeBtn && !b.className.includes("bg-slate-900")) ?? allBtns[1] ?? null;
    const badge = activeBtn?.querySelector("span") ?? null;
    const sectionLabels = Array.from(nav?.querySelectorAll(":scope > div > div:first-child") ?? []);
    const sig = {
      // ---- shell
      rootBg: cs(root, "background-color"),
      rootIsStyleB: root ? root.className.includes("style-b") : null,
      // ---- header
      headerPadTop: cs(header, "padding-top"),
      headerPadInline: cs(header, "padding-inline-start"),
      headerGap: cs(header, "column-gap"),
      menuAria: menuBtn ? menuBtn.getAttribute("aria-label") : null,
      menuBorderWidth: cs(menuBtn, "border-top-width"),
      menuBorderColor: cs(menuBtn, "border-top-color"),
      menuSize: cs(menuBtn, "width"),
      // ---- progress
      trackHeight: cs(track, "height"),
      trackBg: cs(track, "background-color"),
      progressImage: cs(trackInner, "background-image"),
      progressRadius: cs(track, "border-radius"),
      // ---- counter chip
      counterBg: cs(counter, "background-color"),
      counterPadInline: cs(counter, "padding-inline-start"),
      counterRadius: cs(counter, "border-radius"),
      counterColor: cs(counter, "color"),
      // ---- floating pill
      pillBorderWidth: cs(pill, "border-top-width"),
      pillBorderColor: cs(pill, "border-top-color"),
      pillRadius: cs(pill, "border-radius"),
      pillPad: cs(pill, "padding"),
      dividerBg: cs(divider, "background-color"),
      nextBg: cs(nextBtn, "background-color"),
      nextPadInline: cs(nextBtn, "padding-inline-start"),
      nextRadius: cs(nextBtn, "border-radius"),
      prevColor: cs(prevBtn, "color"),
      // ---- main
      mainPadTop: cs(main, "padding-top"),
      mainPadBottom: cs(main, "padding-bottom"),
      mainOverflowY: main ? getComputedStyle(main).overflowY : null,
      // ---- structural indicators (NOT tokens — must not change)
      st_hasAside: Boolean(aside),
      st_railTitle: Boolean(titleEl),
      st_railExit: Boolean(exitBtn),
      st_railFooter: Boolean(aside?.querySelector("div.border-t")),
      st_headerAreaTabs: header?.querySelectorAll("nav button").length ?? 0,
      st_progressChipBordered: track?.closest("div.rounded-2xl") ? 1 : 0,
      st_headerMobileExit: Array.from(header?.querySelectorAll("button") ?? []).some((b) => (b.textContent || "").includes("خروج")),
      st_lockHost: document.querySelector("[data-site-lock-host]")?.getAttribute("data-site-lock-host") ?? null,
      st_lockPresent: Boolean(document.querySelector("[data-site-lock-button='true']")),
      st_dir: main ? getComputedStyle(main).direction : null,
    };
    if (desktop) {
      Object.assign(sig, {
        railWidth: cs(railBox, "width"),
        railBorder: cs(railBox, "border-inline-start-width"),
        railBg: cs(railBox, "background-color"),
        railHeaderPadding: cs(railHeader, "padding"),
        railExitDisplay: cs(exitBtn, "display"),
        railTitleSize: cs(titleEl, "font-size"),
        railTitleWeight: cs(titleEl, "font-weight"),
        railSectionColor: sectionLabels[0] ? cs(sectionLabels[0], "color") : null,
        railSectionSize: sectionLabels[0] ? cs(sectionLabels[0], "font-size") : null,
        activeRailBg: cs(activeBtn, "background-color"),
        activeRailColor: cs(activeBtn, "color"),
        activeBadgeBg: cs(badge, "background-color"),
        railGap: cs(activeBtn, "column-gap"),
        railItemPadX: cs(activeBtn, "padding-inline-start"),
        railItemRadius: cs(activeBtn, "border-radius"),
        railInactiveColor: cs(inactiveBtn, "color"),
        railInactiveBg: cs(inactiveBtn, "background-color"),
      });
    }
    // runtime health
    sig.rt_mainTextLen = ((main?.innerText || "").trim()).length;
    sig.rt_errorBoundary = /خطأ في العرض|تعذّر عرض الدرس|Something went wrong/i.test(document.body.innerText || "");
    sig.rt_hOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    sig.rt_counter = (counter?.textContent || "").trim();
    return sig;
  }, isDesktop);
}

const TOKEN_KEYS = [
  "rootBg", "headerPadTop", "headerPadInline", "headerGap", "menuAria", "menuBorderWidth", "menuBorderColor", "menuSize",
  "trackHeight", "trackBg", "progressImage", "progressRadius",
  "counterBg", "counterPadInline", "counterRadius", "counterColor",
  "pillBorderWidth", "pillBorderColor", "pillRadius", "pillPad", "dividerBg",
  "nextBg", "nextPadInline", "nextRadius", "prevColor",
  "mainPadTop", "mainPadBottom", "mainOverflowY",
];
const RAIL_KEYS = [
  "railWidth", "railBorder", "railBg", "railHeaderPadding", "railExitDisplay", "railTitleSize", "railTitleWeight",
  "railSectionColor", "railSectionSize", "activeRailBg", "activeRailColor", "activeBadgeBg",
  "railGap", "railItemPadX", "railItemRadius", "railInactiveColor", "railInactiveBg",
];

const report = { generatedAt: new Date().toISOString(), phase: PHASE, viewports: {}, errors: {} };

for (const vp of VIEWPORTS) {
  report.viewports[vp.name] = {};
  report.errors[vp.name] = {};
  const errors = report.errors[vp.name];
  const browser = await launchBrowser();
  try {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem("englishwithsomer-site-unlocked", "unlocked"); } catch { /* ignore */ } });
    const page = await ctx.newPage();
    await page.route("**/fonts.googleapis.com/**", (r) => r.abort());
    await page.route("**/fonts.gstatic.com/**", (r) => r.abort());
    await page.route("**/__fonts/*", (r) => {
      const key = r.request().url().split("/__fonts/")[1] ?? "";
      const body = fonts.get(key);
      return body ? r.fulfill({ status: 200, contentType: "font/woff2", body }) : r.abort();
    });
    await page.route("**/__fontfix.css", (r) => r.fulfill({ status: 200, contentType: "text/css; charset=utf-8", body: FONT_CSS }));
    page.on("console", (m) => {
      if (m.type() === "error" && !/fonts\.googleapis|fonts\.gstatic|ERR_FAILED|ERR_BLOCKED|__fonts/.test(m.text())) {
        (errors.global ??= []).push(m.text().slice(0, 200));
      }
    });
    page.on("pageerror", (e) => (errors.global ??= []).push(`PAGEERROR: ${String(e).slice(0, 200)}`));
    page.on("requestfailed", (req) => {
      if (!/fonts\.googleapis\.com|fonts\.gstatic\.com|\/__fonts\//.test(req.url())) {
        (errors.global ??= []).push(`REQUESTFAILED: ${req.url().slice(0, 160)}`);
      }
    });

    let first = true;
    for (const n of LESSONS) {
      const scope = `L${n}`;
      await page.goto(`${ORIGIN}${BASE_URL}#/lesson/${n}`, { waitUntil: "domcontentloaded" });
      if (first) { await page.addStyleTag({ url: "/__fontfix.css" }).catch(() => {}); first = false; }
      await page.waitForSelector(".lesson-main-scroll", { timeout: 30000 });
      await page.waitForTimeout(900);

      const sig = await readSignature(page, vp.desktop);
      report.viewports[vp.name][scope] = sig;

      await page.screenshot({
        path: join(OUT, `lesson${n}-${vp.short}-${PHASE}.png`),
        animations: "disabled",
        caret: "hide",
        timeout: 60000,
      });
      console.log(
        `✓ ${scope} ${vp.name}: rootBg=${sig.rootBg} track=${sig.trackHeight} next=${sig.nextBg} activeRail=${sig.activeRailBg ?? "n/a"} progress=${(sig.progressImage || "").slice(0, 46)}`
      );
    }
    await ctx.close();
  } finally {
    await browser.close().catch(() => {});
  }
}
server.close();

// ===== ملخص الفروق مقابل الدرس 1 (رموز فقط) =====
const summary = {};
for (const vp of VIEWPORTS) {
  summary[vp.name] = {};
  const ref = report.viewports[vp.name].L1;
  for (const n of LESSONS) {
    if (n === 1) continue;
    const cur = report.viewports[vp.name][`L${n}`];
    const keys = vp.desktop ? [...TOKEN_KEYS, ...RAIL_KEYS] : TOKEN_KEYS;
    const tokenDiffs = keys.filter((k) => k in ref && k in cur && ref[k] !== cur[k]);
    const structural = Object.fromEntries(
      Object.entries(cur).filter(([k]) => k.startsWith("st_")).map(([k, v]) => [k, v])
    );
    summary[vp.name][`L${n}`] = { tokenDiffs, diffCount: tokenDiffs.length, structural };
    console.log(`\n[${vp.name}] L${n} vs L1 token diffs (${tokenDiffs.length}): ${tokenDiffs.join(", ") || "NONE"}`);
    for (const k of tokenDiffs) console.log(`   ${k}: L1=${JSON.stringify(ref[k])} | L${n}=${JSON.stringify(cur[k])}`);
  }
}
report.summary = summary;

const reportFile = join(OUT, `precheck-${PHASE}.json`);
writeFileSync(reportFile, JSON.stringify(report, null, 2) + "\n");
const totalDiffs = Object.values(summary).flatMap((v) => Object.values(v).map((x) => x.diffCount)).reduce((a, b) => a + b, 0);
console.log(`\n📄 ${reportFile}`);
console.log(`🖼  ${OUT}/lesson{1,46,47,48}-{desktop,mobile}-${PHASE}.png`);
console.log(`∑ total token differences vs Lesson 1 (both viewports, 3 lessons): ${totalDiffs}`);
