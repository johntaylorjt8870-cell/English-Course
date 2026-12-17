// ============================================================
// سجل الدروس — مصدر واحد للحقيقة عن «كم درسًا مسجَّلًا»
// Fix #6 (تقليل الترابط): الفحوص لا تعرف رقم الدروس بعدد مكتوب
// يدويًا؛ بل تستderiveه من هنا، فتبقى صحيحة عند إضافة درس جديد.
//
// المرجعية = مجلدات src/lessons/lessonN (الحقيقة الأساس):
//   المجلدات ↔ مفاتيح LESSON_LOADERS في loaders.ts ↔ بطاقات CARDS في App.tsx
// أي تباين بين الثلاثة = خطأ تسجيل يُبلَّغ عنه (registrationGaps).
// ============================================================
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const LESSONS_DIR = join(ROOT, "src", "lessons");

/** أرقام الدروس من المجلدات (مرقّمة ومتسلسلة)، كـ number[] مرتّبة. */
export function lessonDirs() {
  return readdirSync(LESSONS_DIR)
    .map((d) => /^lesson(\d+)$/.exec(d)?.[1])
    .filter(Boolean)
    .map(Number)
    .sort((a, b) => a - b);
}

/** مفاتيح سجل المحمّلات LESSON_LOADERS في src/lessons/loaders.ts. */
export function loaderNumbers() {
  const src = readFileSync(join(LESSONS_DIR, "loaders.ts"), "utf8");
  const out = [];
  for (const line of src.split("\n")) {
    const m = /^\s*(\d+):\s*\(\)\s*=>\s*import\(/.exec(line);
    if (m) out.push(Number(m[1]));
  }
  return out.sort((a, b) => a - b);
}

/**
 * أرقام بطاقات الفهرس CARDS في src/App.tsx — نفس نمط المطابقة الذي
 * يعتمده audit-lesson42 (مصروف عليه أنه يعطي 62 اليوم).
 */
export function cardNumbers() {
  const src = readFileSync(join(ROOT, "src", "App.tsx"), "utf8");
  return [...src.matchAll(/n: (\d+),/g)]
    .map((m) => Number(m[1]))
    .sort((a, b) => a - b);
}

/**
 * العدد المتوقع للدروس = عدد المجلدات، مع شرط تسلسل صارم 1..N
 * (أي فجوة أو مجلد زائد عن التسلسل يرمي خطأً بدل عدّ خاطئ هادئ).
 */
export function expectedLessonCount() {
  const dirs = lessonDirs();
  if (dirs.length === 0) throw new Error("لا توجد مجلدات دروس في src/lessons");
  const want = Array.from({ length: dirs.length }, (_, i) => i + 1);
  if (dirs.join(",") !== want.join(",")) {
    throw new Error(`مجلدات الدروس غير متسلسلة 1..${dirs.length}: ${dirs.join(",")}`);
  }
  return dirs.length;
}

/** فجوات التسجيل بين المجلدات والمحمّلات والبطاقات (+ ملف المكوّن). */
export function registrationGaps() {
  const gaps = [];
  const dirs = lessonDirs();
  const loaders = new Set(loaderNumbers());
  const cards = new Set(cardNumbers());
  const dirSet = new Set(dirs);
  if (dirs.length === 0) return ["لا توجد مجلدات دروس إطلاقًا"];
  const max = Math.max(...dirs);
  for (let n = 1; n <= max; n += 1) {
    if (!dirSet.has(n)) gaps.push(`مجلد مفقود: src/lessons/lesson${n}/`);
    if (!loaders.has(n)) gaps.push(`محمّل مفقود في src/lessons/loaders.ts: ${n}`);
    if (!cards.has(n)) gaps.push(`بطاقة مفقودة في src/App.tsx CARDS: ${n}`);
    if (dirSet.has(n) && !existsSync(join(LESSONS_DIR, `lesson${n}`, `Lesson${n}.tsx`))) {
      gaps.push(`ملف مكوّن مفقود: src/lessons/lesson${n}/Lesson${n}.tsx`);
    }
  }
  for (const n of loaders) if (!dirSet.has(n)) gaps.push(`محمّل بلا مجلد: loaders.ts ${n}`);
  for (const n of cards) if (!dirSet.has(n)) gaps.push(`بطاقة بلا مجلد: App.tsx ${n}`);
  return gaps;
}
