#!/usr/bin/env node
// ============================================================
// بوابة اتساق تسجيل الدروس — Fix #6 (تقليل الترابط)
//
// تتحقق من أن نقاط تسجيل الدرس الثلاث تطابق بعضها تمامًا:
//   1) مجلدات src/lessons/lessonN   2) محمّلات loaders.ts   3) بطاقات CARDS
// + وجود LessonN.tsx لكل مجلد + تسلسل 1..N.
// أي درس جديد (63 فما فوق) يُضاف مجلده ومحمّله وبطاقته — وهذه البوابة
// تمنع نسيان أي من النقاط الثلاث قبل وصول الفحوص الأخرى.
//
// الاستخدام: node scripts/check-lesson-registration.mjs   (exit 1 عند الفجوات)
// ============================================================
import {
  cardNumbers,
  expectedLessonCount,
  lessonDirs,
  loaderNumbers,
  registrationGaps,
} from "./lib/lesson-registry.mjs";

const gaps = registrationGaps();
if (gaps.length > 0) {
  console.error(`✗ فجوات تسجيل الدروس (${gaps.length}):`);
  for (const g of gaps) console.error(`  - ${g}`);
  process.exit(1);
}

const total = expectedLessonCount();
const dirs = lessonDirs();
const loaders = loaderNumbers();
const cards = cardNumbers();
console.log(
  `✓ تسجيل الدروس متسق: ${total} درسًا — المجلدات (${dirs.length}) = المحمّلات (${loaders.length}) = البطاقات (${cards.length})، متسلسلة 1..${total}.`,
);
