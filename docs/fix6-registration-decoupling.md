# Fix #6 — تقليل الترابط: فك إحكام الفحوص بعدد الدروس + بوابة تسجيل الدروس

**التاريخ:** 2026-12-17 · **PR:** يُضاف عند الدمج · **الهدف:** جاهزية إضافة الدروس 63 فما فوق دون تعديل الفحوص.

## المشكلة

أضاف الدروس الجديدة كان يعني لمس **8 نقاط** لأن الفحوص كتبت `62` يدويًا:

| الملف | ما كان مكتوبًا يدويًا |
|---|---|
| `scripts/lazy-lesson-host.test.mjs` | `deepEqual(...1..62)` + حلقة `n ≤ 62` |
| `scripts/lesson-error-boundary.test.mjs` | `cards.length === 62` |
| `scripts/audit-error-boundary-browser.mjs` | `count() === 62` |
| `scripts/audit-lazy-loading-browser.mjs` | `count() === 62` |
| `scripts/audit-lesson42.mjs` | `match(/n: (\d+),/g).length === 62` |
| `scripts/audit-runtime-all-lessons.mjs` | `LESSON_COUNT = 62` +3 استخدامات |
| + لا بوابة تربط | `src/lessons/` ↔ `loaders.ts` ↔ `CARDS` |

## الحل

1. **`scripts/lib/lesson-registry.mjs`** — مصدر واحد للحقيقة: `lessonDirs()` (المرجعية = المجلدات)، `loaderNumbers()`، `cardNumbers()`، `expectedLessonCount()` (مع تسلسل صارم 1..N)، `registrationGaps()`.
2. **`scripts/check-lesson-registration.mjs`** — بوابة اتساق التسجيل: المجلدات = المحمّلات = البطاقات + وجود `LessonN.tsx` لكل مجلد (exit 1 عند أي فجوة). مُسجّلة في `package.json` كـ `test:registration` وفي CI (`verify.yml`) بعد `test:types`.
3. **فك الترابط**: الملفات الستة أعلاه تستderive العدّ من السجل بدل كتابته يدويًا.

## أطراف نطاق صارمة وُسّعت (بنفس مجموعة التكامل في ل41/42/43)

- `scripts/audit-lesson33.mjs` (`fix4Scope`): + `scripts/lib/lesson-registry.mjs` + `scripts/lesson-error-boundary.test.mjs`.
- `scripts/audit-lesson44.mjs` (`allowedLesson44Scope`): + مجموعة التكامل القياسية (verify.yml, package.json, App.tsx, loaders.ts, src/shared/, أي `scripts/*.mjs|ts`, و`docs/lessonN-static-audit.json`) — كان يمنع حتى `package.json`.

## البرهان: محاكاة الدرس 63 (أُعيدت بالكامل بعد الاختبار)

1. إنشاء `src/lessons/lesson63/Lesson63.tsx` + سطر في `loaders.ts` + بطاقة في `CARDS`.
2. بوابة التسجيل: `✓ 63 درسًا — المجلدات (63) = المحمّلات (63) = البطاقات (63)`.
3. الفحوص التي كانت تكتب `62`: **lazy test ✓ · error-boundary test ✓** — كلها تعبر ديناميكيًا.
4. اختبار سلبي: حذف سطر محمّل واحد → البوابة `exit 1` مع ذكر الفجوة بالاسم.
5. أُلغيت المحاكاة بالكامل (App.tsx/loaders.ts نظيفة مقابل HEAD).

## حالة الفحوص بعد الجولة

- `test:registration` ✓ · typecheck 243/243 ✓ · test:types ✓ · lazy ✓ · eb ✓ · english+BIDI ✓ · navigation 256/0 ✓ · nlo 112/0 ✓ · nlb 472/0 ✓ · eb-browser ✓ · lazy-browser 24/24 ✓ · runtime smoke ✓ · interaction/final-test/coverage/unit ✓ · l42 1672 ✓ · l44 59 ✓ · l62-structures ✓ · build ✓.
- السلسلة `audit:english-direction`: كل ما عدا **موروثين معروفين** (أدناه) — شغّلت الباقي يدويًا: l36–l52 كلها ✓.

## موروثة (مثبتة — خارج النطاق، ليست جديدة من هذا العمل)

- **`audit-lesson35` 386/387** — إخفاق `#/lesson/35 renders Lesson 35 through App.tsx` (توقيت lazy في jsdom، `tick=60ms`) — **موجود على القاعدة**: أُعيد إنتاجه على HEAD النظيف عبر `git stash` بنفس الفشل · موثّق مسبقًا في `fix5-visual-unification.md` §15.
- **`audit-source-reveal` 1/63** — معروف مسبقًا.
- (أُصلحًا منذ ملاحظات السجل القديمة: final-test/coverage/render-direction/nlb — كلها خضراء اليوم.)


## الشريحة 2 (2026-12-17) — استخراج ذاكرة الدروس إلى lessonKit

**المشكلة:** `kit61` و`kit62` نسخا كتلة سياق الذاكرة نفسها حرفيًا (~20 سطر: `MemoryContext` + `MemoryProvider` + `useMemory` + `useMemorySnapshot` مع نفس رسائل الخطأ ونفس منطق `hasOwnProperty`)، ودرس63 كان سينسخها ثالثًا.

**الحل:**
- `createLessonMemory(label)` في `src/shared/lessonKit.tsx` — مضافة فقط (لا تغيير على أي مُصدِّر قائم).
- `kit61.tsx` و`kit62.tsx` يستخدمانها مع **الاحتفاظ بأسماء التصدير المعتادة بالضبط** (`MemoryProvider61`…) — ففحص `audit-lesson61:132` الذي يبحث عن الأسماء في `Lesson61.tsx` يمر عبر أسطر الاستيراد كما هي.
- `LESSON_WORKFLOW.md`: قسم «Shared building blocks» — وصفة الدرس الجديد (Shell + createLessonMemory + lessonKit + FinalTest + TeachersSpace + بوابة التسجيل).

**التحقق:** typecheck 243/243 · registration 62 ✓ · `audit-lesson61` ✓ (يضمّن حزمة kit61 الجديدة) · `audit-lesson62-structures` ✓ · english+BIDI (يرندر62 درسًا) · navigation 256/0 · final-test/coverage ✓ · lazy/eb/unit ✓ (تحزم lessonKit) · runtime smoke ✓ · build 13.73s · preview 200.

**خارج النطاق عن قصد:** واجهة بوابة المعلم (`TEACHER_PASSWORD_NN` في27 ملفًا) — منطق كل منطقة معلّم مختلف فعلًا (استيراد مفاتيح ديناميكي، callbacks) والفحص يقودها DOM؛ لا استخراج دون دراسة مستقلة.