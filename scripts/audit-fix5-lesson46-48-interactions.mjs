#!/usr/bin/env node
/**
 * Fix #5 — Batch 10: تفاعل وكروم الدروس 46 / 47 / 48 (مكتب 1440×900 + جوال 375×812).
 *
 * يغطي: مطابقة حيّة لرموز Chrome المحسوبة مقابل الدرس 1 بنفس المتصفح، التنقّل
 * (التالي/السابق/السكة/الدرج)، لوحة المفاتيح، RTL، قفل الموقع الفعلي،
 * والجولة الكاملة على كل شريحة في كل درس وفي كل مقاس، مع فحص console/pageerror/
 * requestfailed. لا يُعدِّل أي كود تطبيقي.
 *
 * تشغيل بعد `npm run build`:
 *   node scripts/audit-fix5-lesson46-48-interactions.mjs
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync, mkdirSync, unlinkSync } from "node:fs";
import { join, extname, resolve } from "node:path";
import { execSync } from "node:child_process";
import chromium from "@sparticuz/chromium";
import { chromium as playwright } from "playwright-core";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const DIST = join(ROOT, "dist");
const BASE_URL = "/English-Course/";
const VIEWPORTS = [
  { name: "desktop-1440x900", width: 1440, height: 900, desktop: true },
  { name: "mobile-375x812", width: 375, height: 812, desktop: false },
];
// lesson → عدد الشرائح الفعلي (العدّاد في الهيدر)
const LESSONS = { 46: 39, 47: 46, 48: 52 };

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

// خطوط بديلة من حزم @fontsource الموجودة في lockfile (لا اعتماد جديد).
const fontFile = (pkg, needle) => {
  try {
    const dir = join(ROOT, "node_modules", "@fontsource", pkg, "files");
    const f = readdirSync(dir).find((n) => n.includes(needle) && n.endsWith(".woff2"));
    return f ? readFileSync(join(dir, f)) : null;
  } catch { return null; }
};
const fonts = new Map();
const addFont = (key, pkg, needle) => { const b = fontFile(pkg, needle); if (b) fonts.set(key, b); };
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

let pass = 0, fail = 0;
const failures = [];
function check(scope, ok, detail) {
  if (ok) { pass++; console.log(`✓ [${scope}] ${detail}`); }
  else { fail++; failures.push(`${scope}: ${detail}`); console.log(`✗ [${scope}] ${detail}`); }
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

const readSignature = (page, desktop) => page.evaluate((isDesktop) => {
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
    rootBg: cs(root, "background-color"),
    headerPadTop: cs(header, "padding-top"),
    headerPadInline: cs(header, "padding-inline-start"),
    headerGap: cs(header, "column-gap"),
    menuAria: menuBtn ? menuBtn.getAttribute("aria-label") : null,
    menuBorderWidth: cs(menuBtn, "border-top-width"),
    menuBorderColor: cs(menuBtn, "border-top-color"),
    menuSize: cs(menuBtn, "width"),
    trackHeight: cs(track, "height"),
    trackBg: cs(track, "background-color"),
    progressImage: cs(trackInner, "background-image"),
    progressRadius: cs(track, "border-radius"),
    counterBg: cs(counter, "background-color"),
    counterPadInline: cs(counter, "padding-inline-start"),
    counterRadius: cs(counter, "border-radius"),
    counterColor: cs(counter, "color"),
    pillBorderWidth: cs(pill, "border-top-width"),
    pillBorderColor: cs(pill, "border-top-color"),
    pillRadius: cs(pill, "border-radius"),
    pillPad: cs(pill, "padding"),
    dividerBg: cs(divider, "background-color"),
    nextBg: cs(nextBtn, "background-color"),
    nextPadInline: cs(nextBtn, "padding-inline-start"),
    nextRadius: cs(nextBtn, "border-radius"),
    prevColor: cs(prevBtn, "color"),
    mainPadTop: cs(main, "padding-top"),
    mainPadBottom: cs(main, "padding-bottom"),
    mainOverflowY: main ? getComputedStyle(main).overflowY : null,
  };
  if (isDesktop) {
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
  return sig;
}, desktop);

const heading = (page) => page.evaluate(() => {
  const h = document.querySelector("header div.truncate") ?? document.querySelector("header");
  return (h?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
});
const counterText = (page) => page.evaluate(() =>
  (document.querySelector("header span.rounded-lg")?.textContent || "").replace(/\s+/g, " ").trim());
const stepOf = (t) => { const m = (t || "").match(/(\d+)\s*\/\s*(\d+)/); return m ? { step: +m[1], total: +m[2] } : null; };

for (const vp of VIEWPORTS) {
  const errors = [];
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
      if (m.type() === "error" && !/fonts\.googleapis|fonts\.gstatic|ERR_FAILED|ERR_BLOCKED|__fonts/.test(m.text())) errors.push(m.text().slice(0, 200));
    });
    page.on("pageerror", (e) => errors.push(`PAGEERROR: ${String(e).slice(0, 200)}`));
    page.on("requestfailed", (req) => {
      if (!/fonts\.googleapis\.com|fonts\.gstatic\.com|\/__fonts\//.test(req.url())) errors.push(`REQUESTFAILED: ${req.url().slice(0, 160)}`);
    });

    // ---------- 1) مرجع الدرس 1 (نفس المتصفح/المقاس) ----------
    await page.goto(`${ORIGIN}${BASE_URL}#/lesson/1`, { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ url: "/__fontfix.css" }).catch(() => {});
    await page.waitForSelector(".lesson-main-scroll", { timeout: 30000 });
    await page.waitForTimeout(900);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(230);
    const ref = await readSignature(page, vp.desktop);
    check(`ref ${vp.name}`, Boolean(ref.rootBg), `قراءة مرجع Lesson 1 (${ref.rootBg})`);

    for (const [lessonKey, total] of Object.entries(LESSONS)) {
      const lesson = Number(lessonKey);
      const scope = `L${lesson} ${vp.name}`;
      await page.goto(`${ORIGIN}${BASE_URL}#/lesson/${lesson}`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".lesson-main-scroll", { timeout: 30000 });
      await page.waitForTimeout(850);

      // ---------- 2) الصحة العامة ----------
      const bodyText = await page.locator("body").innerText();
      check(scope, !/خطأ في العرض|تعذّر عرض الدرس|Something went wrong/i.test(bodyText), "لا Error Boundary مُطلَّق");
      const cnt0 = await counterText(page);
      const s0 = stepOf(cnt0);
      check(scope, s0?.total === total, `العدّاد يشير إلى ${total} شريحة (وجد: ${cnt0 || "—"})`);

      // ---------- 3) مطابقة رموز Chrome الحيّة مع الدرس 1 ----------
      await page.mouse.move(1, 1);
      await page.waitForTimeout(230);
      const sig = await readSignature(page, vp.desktop);
      const keys = vp.desktop ? [...TOKEN_KEYS, ...RAIL_KEYS] : TOKEN_KEYS;
      const diffs = keys.filter((k) => k in ref && ref[k] !== sig[k]);
      check(scope, diffs.length === 0, `رموز Chrome مطابقة للدرس 1 (${keys.length} رمزًا، فروق: ${diffs.length})${diffs.length ? " → " + diffs.slice(0, 4).join(", ") : ""}`);
      check(scope, sig.rootBg === ref.rootBg, `rootBg محسوب = ${sig.rootBg} (الدرس 1: ${ref.rootBg})`);

      // ---------- 4) RTL + قفل الموقع ----------
      const dir = await page.evaluate(() => getComputedStyle(document.querySelector(".lesson-main-scroll")).direction);
      check(scope, dir === "rtl", `اتجاه main = ${dir}`);
      const lockCount = await page.locator("[data-site-lock-button='true']:visible").count();
      check(scope, lockCount >= 1, "زر قفل الموقع مرئي");

      // ---------- 5) التالي / السابق ----------
      const h0 = await heading(page);
      await page.locator("[data-step-nav='next']").first().click();
      await page.waitForTimeout(400);
      const h1 = await heading(page);
      check(scope, Boolean(h1) && h1 !== h0, `التالي: تغيّرت الشريحة (${(h0 || "").slice(0, 30)} → …)`);
      await page.locator("[data-step-nav='prev']").first().click();
      await page.waitForTimeout(400);
      const h2 = await heading(page);
      check(scope, h2 === h0, "السابق: عادت للشريحة الأولى");

      // ---------- 6) تنقّل السكة (مكتب) أو الدرج (جوال) ----------
      if (vp.desktop) {
        const railButtons = page.locator("div.w-72 aside:visible nav button");
        const n = await railButtons.count();
        check(scope, n === total, `عناصر السكة = ${n} (متوقع ${total})`);
        const target = railButtons.nth(4);
        const label = (await target.innerText()).trim();
        await target.click();
        await page.waitForTimeout(450);
        const h3 = await heading(page);
        check(scope, Boolean(h3) && h3 !== h0, `نقر السكة (${label.slice(0, 28)}) → شريحة جديدة`);
        await railButtons.nth(0).click();
        await page.waitForTimeout(400);
        check(scope, (await heading(page)) === h0, "العودة لأول شريحة من السكة");
      } else {
        const menuBtn = page.locator('button[aria-label="فهرس الدرس"]');
        check(scope, (await menuBtn.count()) === 1, "زر ☰ «فهرس الدرس» موجود");
        await menuBtn.click();
        await page.waitForTimeout(500);
        const drawerBtns = page.locator("div.fixed aside:visible nav button");
        const dn = await drawerBtns.count();
        check(scope, dn === total, `الدرج يحوي ${dn} عنصرًا (متوقع ${total})`);
        const dTarget = drawerBtns.nth(4);
        const dLabel = (await dTarget.innerText()).trim();
        await dTarget.click();
        await page.waitForTimeout(550);
        const h4 = await heading(page);
        check(scope, Boolean(h4) && h4 !== h0, `اختيار من الدرج (${dLabel.slice(0, 28)}) → شريحة جديدة`);
        // الدرج هو <aside class="flex h-full flex-col"> داخل الحاوية المثبَّتة.
        // لا نستخدم "aside:visible" العام لأن محتوى بعض الشرائح يحتوي <aside> (مثل .l46-note).
        const drawerLeft = await page.evaluate(() => {
          const overlays = [...document.querySelectorAll("div.fixed.inset-0, div.fixed")];
          return overlays.some((ov) => {
            const box = ov.getBoundingClientRect();
            if (box.width < 200 || box.height < 300) return false;
            return [...ov.querySelectorAll("aside")].some((a) => {
              const r = a.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && a.className.includes("flex h-full flex-col");
            });
          });
        });
        check(scope, drawerLeft === false, "الدرج انغلق بعد الاختيار (أُزيل من DOM)");

      }

      // ---------- 7) لوحة المفاتيح (بعد إبعاد التركيز عن الأزرار بنقرة على الهيدر) ----------
      await page.evaluate(() => document.activeElement?.blur?.());
      await page.locator("header div.truncate").first().click({ force: true }).catch(() => {});
      const k0 = await heading(page);
      await page.keyboard.press("ArrowLeft");
      await page.waitForTimeout(300);
      const k1 = await heading(page);
      check(scope, k1 !== k0, "ArrowLeft ينتقل شريحة");
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(300);
      const k2 = await heading(page);
      check(scope, k2 === k0, "ArrowRight يعود للشريحة السابقة");
      await page.keyboard.press("Space");
      await page.waitForTimeout(300);
      check(scope, (await heading(page)) === k1, "Space ينتقل شريحة");

      // ---------- 8) قفل الموقع الفعلي ----------
      const preErrors = errors.length;
      const lockBtn = page.locator("[data-site-lock-button='true']:visible").first();
      await lockBtn.click();
      await page.waitForTimeout(650);
      const gateVisible = await page.locator("#site-password").isVisible().catch(() => false);
      const unlocked = await page.evaluate(() => localStorage.getItem("englishwithsomer-site-unlocked"));
      check(scope, gateVisible, "النقر على القفل يعرض بوابة كلمة المرور");
      check(scope, unlocked !== "unlocked", "القفل أزال حالة فتح الموقع");
      check(scope, errors.length === preErrors, "لا أخطاء console إضافية عند تفعيل القفل");

      // استعادة الـfixture ثم إعادة تحميل (لا يفتح القفل بإدخال كلمة المرور)
      await page.evaluate(() => localStorage.setItem("englishwithsomer-site-unlocked", "unlocked"));
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForSelector(".lesson-main-scroll", { timeout: 30000 });
      await page.waitForTimeout(700);
      check(scope, (await stepOf(await counterText(page)))?.total === total, "بعد إعادة التحميل: الدرس يعمل والعدّاد سليم");

      // ---------- 9) الجولة الكاملة على كل شريحة ----------
      const walkErrorsBefore = errors.length;
      let walked = 0;
      const empty = [];
      for (let i = 0; i < total; i++) {
        await page.waitForTimeout(130);
        const textLen = await page.evaluate(() => {
          const c = document.querySelector(".lesson-content-container") ?? document.querySelector(".lesson-main-scroll");
          return (c?.innerText || "").replace(/\s+/g, " ").trim().length;
        });
        if (textLen > 40) walked++;
        else empty.push(`#${i + 1}:${textLen}`);
        if (i < total - 1) {
          await page.locator("[data-step-nav='next']").first().click();
          await page.waitForTimeout(240);
        }
      }
      const endStep = stepOf(await counterText(page));
      check(scope, walked === total, `جولة كاملة: ${walked}/${total} شريحة رُسمت غير فارغة${empty.length ? " | فارغة: " + empty.slice(0, 4).join(",") : ""}`);
      check(scope, endStep?.step === total && endStep?.total === total, `الوصول لآخر شريحة (${await counterText(page)})`);
      check(scope, errors.length === walkErrorsBefore, errors.length === walkErrorsBefore ? "لا أخطاء أثناء الجولة الكاملة" : `أخطاء الجولة: ${errors.slice(walkErrorsBefore, walkErrorsBefore + 2).join(" | ")}`);

      // ---------- 10) لا فيض أفقي ----------
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(scope, overflow === 0, `لا فيض أفقي (${overflow}px)`);
    }

    check(`console ${vp.name}`, errors.length === 0, errors.length === 0 ? "صفر أخطاء console/pageerror/requestfailed" : `أخطاء: ${errors.slice(0, 3).join(" | ")}`);
    await ctx.close();
  } finally {
    await browser.close().catch(() => {});
  }
}

console.log(`\n===== Fix #5 Batch 10 (L46/L47/L48) interactions: ${pass} نجح · ${fail} فشل =====`);
if (fail) {
  console.log(failures.map((f) => " - " + f).join("\n"));
  process.exitCode = 1;
}
server.close();
