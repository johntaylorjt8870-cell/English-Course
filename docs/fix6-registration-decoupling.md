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

## الشريحة 3 (2026-12-07) — تقسيم الدرس 27 إلى ملفات

**المشكلة:** `src/lessons/lesson27/Lesson27.tsx` بلغ **3068 سطرًا** في ملف واحد: 44 خطوة + 8 ملخّصات + 7 أدوات محلية + غلاف + اختبار + حلول + منطقة معلّم. هذا يجعل أي تعديل على خطوة واحدة تعديلًا في ملف ضخم، ويخالف نمط الدروس الحديثة (Lesson1Shell + ملفات مراحل).

**لماذا الدرس 27 وليس الغلاف؟** قارنّا كتل الأغلفة في L14/L20/L24: المكوّن المشترك الوحيد هو الصنف الجذري `rounded-[2rem] border-2`، والأبناء هوية كل درس (`FormulaBoard14`/`COVER_PLAN_14`، كتلة L20 السيانية، رأس L24 الداكن)، وهي مثبّتة في فحوص l41/l42/l54-browser. الاستخراج كان سيعني إعادة كتابة هوية كل درس مقابل توفير أسطر — **رُفض بالدليل**. تقسيم L27 صفري المخاطر: نقل موضعي بلا تغيير في السلوك.

**ما جرى (نقل حرفي، لا إعادة كتابة):**
- `src/lessons/lesson27/Steps27.tsx` (**جديد، 2222 سطرًا**): نظام الأدوار `R27`/`P`، الأدوات المحلية (`TenseChip`/`Lab`/`PlatformPanel`/`SourceReveal`/`FormulaStrip`/`DualPastTimeline`/`McqRow`)، `CoverStep`+`BridgeStep`+`ObjectivesStep`، الخطوات `S1`–`S44`، الملخّصات (`GoldenSummary`/`WordsSummary`/`KeyRule`/`TenseMap`/`FinalRule`/`ClosingStep`)، ومحور العرض: `type Slide` + `export const slides` + `export function SlideBody`.
- `src/lessons/lesson27/Lesson27.tsx` (**885 سطرًا، من 3068**): الرأس والاستيرادات و`ACCENT27` ثم الكروم: `TestArea27` · `Solutions27` · `TeacherArea27` · التصدير الافتراضي، مع سطر واحد جديد: `import { slides, SlideBody } from "./Steps27";`.
- **الحافة أحادية الاتجاه مؤكدة قبل القصّ:** الكتلة المنقولة لا تشير إلى أي شيء من كتلة الكروم (لا `TestArea`/`Solutions`/`Teacher`/`FinalTest`/`Shell`/`ACCENT27`)؛ والكروم يحتاج فقط `slides` + `SlideBody` — بلا استيراد دائري.
- `data.ts` لم يُمَس.

**الفجوة المنطقية أُغلقت:** الفحوص كانت تقرأ ملفًا واحدًا صريحًا (`lesson27/Lesson27.tsx`). صار:
- `audit-lesson27.mjs`: متغيّر `steps` يقرأ `Steps27.tsx`؛ عبارات المصدر والجمل الخاطئة و`TYPO_S43_Q2` و`data-en-seq` و`dir="ltr"` و`PlatformTag` والتحقّق السلبي من التقسيم الحرفي → **OR بين الملفين**؛ قائمة `slides` وعدّ 53 خطوة وعدّ `<SourceReveal>` ومكوّن `SourceReveal` → تُقرأ من `steps`؛ عدّادات الكروم (`data-slide-counter`، السابق/التالي، الأسهم، درج الجوال) بقيت على `view`. النتيجة **363/363**.
- `audit-source-reveal.mjs`: `Steps27.tsx` أُضيف إلى مجموعة `badgeFiles` المسموحة (استُبدل به `Lesson27.tsx` الذي لم يبقَ فيه وسم)، وحلقة مكوّن سطر المصدر تقرأ `Steps27.tsx`، وعدّ `s27` (الهدف 10) يقرأ الملفين معًا. النتيجة **1/63 = الموروث المعروف** فقط.
- `audit-final-test.mjs` و`check-english-direction.mjs`: **بلا تغيير** (يقرآن `Lesson27.tsx` بحثًا عن `FinalTest`/اسم التصدير — كلاهما بقي).

**حرّاس النطاق:** أُوسّعت أربعة حرّاس (l33 · l41 · l42 · l43) ومُنع لائحة l44، كلها بإضافة `src/lessons/lesson27/` مع تعليق «Fix #6 (slice 3): تقسيم داخلي للدرس 27» — نفس نمط توسيع الجولات السابقة. القوائم السلبية صارت `lesson(?!27/)`.

**التحقق:** typecheck **243/243** (صفر انحدار) · registration 62=62=62 ✓ · `audit-lesson27` 363/363 ✓ · `audit-source-reveal` 1/63 (موروث) ✓ · `audit-lesson33` 1533/0 ✓ · l41 891 ✓ · l42 1672 + l42-dom 23645 ✓ · l43 572 + l43-dom 17859 ✓ · l44 59 ✓ · l45–l52 ✓ · final-test + coverage ✓ · render-direction ✓ · bidi-mixed ✓ · navigation-lock-overlap ✓ · check:english-direction 1831 + BIDI 59/59 ✓ · navigation 256/0 ✓ · unit ✓ · lazy ✓ · eb ✓ · test:types ✓ · l61 + l61-source ✓ · l62-structures ✓ · runtime smoke ✓ (بلا إخفاقات) · build 12.86s ✓ · preview 200.

**إثبات أن النقل حرفي (لا حذف):** قارنّا مجموع أسطر الملف الأصلي (HEAD) بمجموع `Lesson27.tsx` + `Steps27.tsx` الجديدين. النتيجة: **صفر أسطر محتوى مفقودة** — الفرق الكامل سطران فقط (`const slides` → `export const slides`، `function SlideBody` → `export function SlideBody`) زائد 9 أسطر جديدة (سطر استيراد + تعليق رأس الملف + تصديران). لا إعادة كتابة، لا حذف، لا تغيير نص للطالب.

**الدروس 3–9 مجمّدة ولم تُمَس.** لم يُغيَّر أي سلوك أو نص للطالب — نقل ملفات محض.
