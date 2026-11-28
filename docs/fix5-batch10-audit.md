# Fix #5 — الدفعة العاشرة: توحيد رموز Chrome للدروس 46 و47 و48 (رمز واحد لكل درس)

> **تاريخ:** 2026-11-28 · **الفرع:** `arena/f850a71e-english-course` · **القاعدة:** `32416b5460295e903a896dc364192b02458fbd1f` (= `origin/main` = دمج PR #129)
> **الحالة:** منفَّذة بعد موافقة صريحة على **Rank 1** (الدروس 46 و47 و48 فقط، رمز `rootBg` فقط).
> **الأدلة:** `docs/fix5-visual-batch10/` · **السكربتات:** `scripts/audit-fix5-batch10-precheck.mjs` و`scripts/audit-fix5-lesson46-48-interactions.mjs`

---

## 1) المزامنة الإلزامية + إعادة فحص PRs المفتوحة

| البند | النتيجة |
| --- | --- |
| `git fetch origin --prune` | نجح |
| `origin/main` / رأس الفرع / `merge-base` | `32416b5460295e903a896dc364192b02458fbd1f` — متطابقة، `0 ahead / 0 behind` |
| الشجرة قبل التعديل | نظيفة (`0` تغييرات متتبَّعة) |
| PR #129 | **MERGED** — `2026-11-28T19:56:25Z`، merge commit `32416b5` |
| الفرع السابق `arena/c94701d5-english-course` | محذوف من الـremote ولا نسخة محلية |
| **PR #41** (إعادة فحص) | OPEN · **DRAFT** · `CONFLICTING/DIRTY` · قاعدته `1f879216` (متقادمة) · **ملفات الدروس 1–32 فقط** + `src/index.css` + `src/shared/*` |
| **PR #69** (إعادة فحص) | OPEN · `CONFLICTING/DIRTY` · **`src/App.tsx` + `lesson37/*` فقط** |
| **تداخل مع الدروس 46/47/48** | **NONE** — فُحص بقائمة ملفات كل PR: لا `lesson46` ولا `lesson47` ولا `lesson48` ولا أي ملف مشترك نلمسه |

لم يُلمس أي من الـPRs المفتوحة بأي شكل، ولم تُعدَّل أي قاعدة أو فرع.

## 2) النطاق المنفَّذ حرفيًا (3 أسطر · 3 ملفات CSS)

| # | الملف | قبل | بعد (مرجع الدرس 1) |
| --- | --- | --- | --- |
| 1 | `src/lessons/lesson46/lesson46.css:23` | `--l46-canvas: #f1f5f9;` | `--l46-canvas: #f4f6fb;` |
| 2 | `src/lessons/lesson47/lesson47.css:24` | `--l47-canvas: #f7f1e8;` | `--l47-canvas: #f4f6fb;` |
| 3 | `src/lessons/lesson48/lesson48.css:23` | `--l48-canvas: #edf2f9;` | `--l48-canvas: #f4f6fb;` |

```diff
--- a/src/lessons/lesson46/lesson46.css   +++ b/src/lessons/lesson46/lesson46.css
@@ -20,7 +20,7 @@
-  --l46-canvas: #f1f5f9;
+  --l46-canvas: #f4f6fb;
--- a/src/lessons/lesson47/lesson47.css   +++ b/src/lessons/lesson47/lesson47.css
@@ -21,7 +21,7 @@
-  --l47-canvas: #f7f1e8;
+  --l47-canvas: #f4f6fb;
--- a/src/lessons/lesson48/lesson48.css   +++ b/src/lessons/lesson48/lesson48.css
@@ -20,7 +20,7 @@
-  --l48-canvas: #edf2f9;
+  --l48-canvas: #f4f6fb;
```

**آلية الرمز:** `--lNN-canvas` هو **الطبقة الصلبة الأخيرة** في كومة خلفية الجذر، بعد تدرّجات الهوية:

```css
.lesson46 { background: radial-gradient(… #e0e7ff …), radial-gradient(… #e0f2fe …), var(--l46-canvas); }
.lesson47 { background: radial-gradient(… #f7e3d0 …), radial-gradient(… #efe6f5 …), var(--l47-canvas); }
.lesson48 { background: linear-gradient(grid-x …), linear-gradient(grid-y …),
                        radial-gradient(… #dbe8fb …), radial-gradient(… #e4eef8 …), var(--l48-canvas); }
```

لذلك تغيير المتغيّر وحده **لا يحذف ولا يعدّل أي تدرّج هوية ولا الشبكة الهندسية** (يظهر ذلك في `lesson48-desktop-after.png`: شبكة المخطط والمصادر المتوهّجة باقية). و`--lNN-canvas` **لا يُستخدم في أي موضع آخر** في أي ملف (تحقُّق `grep` على `src/` لكل درس: سطر التعريف + سطر واحد فقط داخل `background`).

### لم يُلمس إطلاقًا
لا **TSX** ولا **data** ولا `src/shared/*` ولا `App.tsx` ولا `index.css` ولا أي درس آخر ولا الدروس 1–9. كل المتغيّرات الأخرى (`--l46-violet*`, `--l46-amber*`, `--l47-wine*`, `--l47-gold*`, `--l48-deep*`, `--l48-signal*`, `--tone*`, `--lNN-paper`, `--lNN-line`, الظلال، الأنصاف، الخطوط) بقيت كما هي، وكذلك الرسوم التوضيحية والمحتوى والتمارين والتفاعلات والتنقّل.

## 3) القياس الفعلي قبل/بعد (Chromium حقيقي · 1440×900 و375×812)

| الدرس | قبل (مكتب) | قبل (جوال) | بعد (مكتب) | بعد (جوال) | مرجع L1 |
| --- | --- | --- | --- | --- | --- |
| 46 | `#f1f5f9` | `#f1f5f9` | `#f4f6fb` | `#f4f6fb` | `#f4f6fb` |
| 47 | `#f7f1e8` | `#f7f1e8` | `#f4f6fb` | `#f4f6fb` | `#f4f6fb` |
| 48 | `#edf2f9` | `#edf2f9` | `#f4f6fb` | `#f4f6fb` | `#f4f6fb` |

| المؤشر | قبل | بعد |
| --- | --- | --- |
| فروق رموز Chrome مقابل L1 (مكتب، 44 رمزًا) | 1 · 1 · 1 | **0 · 0 · 0** |
| فروق رموز Chrome مقابل L1 (جوال، 27 رمزًا) | 1 · 1 · 1 | **0 · 0 · 0** |
| **مجموع الفروق (3 دروس × مقاسان)** | **6** | **0** |
| المؤشرات البنيوية (aside/rail title/exit/footer/area tabs/lock host/dir) | — | **لا تغيير** (مطابقة 1:1 قبل/بعد) |
| انحراف الدرس 1 (المرجع) | — | **صفر** (0 حقول متغيّرة) |

**دليل العزل:** مقارنة كل الحقول المقيسة قبل/بعد تُظهر أن **الحقل الوحيد المتغيّر** في الدروس الثلاثة وفي المقاسين هو `rootBg`:
```
desktop L46 | structural: NONE | tokens: rootBg
desktop L47 | structural: NONE | tokens: rootBg
desktop L48 | structural: NONE | tokens: rootBg
mobile  L46 | structural: NONE | tokens: rootBg
mobile  L47 | structural: NONE | tokens: rootBg
mobile  L48 | structural: NONE | tokens: rootBg
```

### تباين الدرس 46 (تأكيدات `.l46-*` السبعة على شريحة `three-doors`)
قِيست داخل الصفحة نفسها في الحالة الحالية ثم بمحاكاة القيمة القديمة (`--l46-canvas: #f1f5f9`):

| المحدِّد | قبل | بعد |
| --- | --- | --- |
| `.l46-slide-head h1` | 17.85 | 17.85 |
| `.l46-door-tab--stop` | 7.97 | 7.97 |
| `.l46-door-tab--choice` | 8.24 | 8.24 |
| `.l46-door-tab--need` | 8.57 | 8.57 |
| `.l46-door-detail p[lang="en"]` | 17.06 | 17.06 |
| `.l46-note` | 6.84 | 6.84 |
| `.l46-button--dark` | 17.85 | 17.85 |

**النتيجة:** لا تتغيّر أي نسبة تباين (الحد 4.5:1، وأدنى قيمة 6.84:1) — لأن البطاقات وأسطح النص معتمة (opaque) والخلفية الجذرية لا تدخل في تركيب لونها.

## 4) نتائج الفحوص (كلها بعد التعديل، على `dist` مبني من نفس الكود)

| الفحص | النتيجة |
| --- | --- |
| `npm run typecheck` (ratchet) | **0 انحدارات** — 309/310 في 23 ملفًا («1 legacy error resolved» كما في القاعدة) |
| `npm test` | **18/18** |
| `npm run test:error-boundary` | **6/6** |
| `npm run test:lazy-loading` | **8/8** |
| `npm run check:english-direction` | **59/59** BIDI |
| `npm run build` | **نجاح** (مع بوابة `audit:lesson62-structures`) |
| `node scripts/audit-lesson46.mjs` | **766/766** |
| `node scripts/audit-lesson47.mjs` | **773/773** |
| `node scripts/audit-lesson48.mjs` | **724/724** |
| `node scripts/audit-lesson46-browser.mjs` | **564/564** (يشمل تأكيدات التباين السبعة) |
| `node scripts/audit-lesson47-browser.mjs` | **662/662** |
| `node scripts/audit-lesson48-browser.mjs` | **754/754** |
| `node scripts/interaction-test.mjs` | **558/558** |
| `node scripts/audit-lesson-navigation.mjs` | **256/256** |
| `node scripts/audit-runtime-all-lessons.mjs --lessons=46,47,48` | **160/160** فحصًا · تنقّل **40/40** · Error Boundary بمقاسين · **0 إخفاقات** (بيئيًا: خطوط في 3 دروس) |
| `scripts/audit-fix5-batch10-precheck.mjs --phase=after` | **0** فروق رموز مقابل L1 في المقاسين |
| `scripts/audit-fix5-lesson46-48-interactions.mjs` (**جديد**) — تشغيل أول | **139/139** (بعد إصلاح تأكيد واحد في السكربت — انظر §5) |
| ↳ إعادة تأكيد (تشغيل ثانٍ) | **139/139 · 0 فشل** |

### تغطية السكربت التفاعلي الجديد (139 تأكيدًا)
لكل درس (46/47/48) وفي كل مقاس (1440×900 و375×812): قراءة مرجع الدرس 1 **في نفس المتصفح والمقاس** → مطابقة **28 رمز Chrome** على الجوال و**45** على المكتب بفروق = 0 · `rootBg` محسوب = مرجع L1 · لا Error Boundary · العدّاد يعرض العدد الصحيح (39/46/52) · RTL · زر القفل مرئي · التالي/السابق · **السكة على المكتب بعدد عناصر = عدد الشرائح** ونقرها والعودة · **الدرج على الجوال** (☰ «فهرس الدرس» → عدد العناصر → اختيار → إغلاق الدرج من DOM) · لوحة المفاتيح `ArrowLeft`/`ArrowRight`/`Space` · **قفل الموقع الفعلي** (بوابة `#site-password` + إزالة `localStorage` + إعادة التحميل) · **جولة كاملة على كل شريحة** (39/39، 46/46، 52/52 غير فارغة + الوصول لآخر شريحة) · لا فيض أفقي · **صفر أخطاء console/pageerror/requestfailed**.

## 5) النتائج الأصلية مقابل الإعادات (دون إخفاء)

1. **التشغيل الأول للسكربت التفاعلي: 136 نجح · 3 فشل.** الفشل الثلاثي: `الدرج انغلق بعد الاختيار` في الجوال للدروس الثلاثة.
   - **التشخيص (بمسبار مستقل):** التطبيق **صحيح** — بعد اختيار شريحة من الدرج يُزال الدرج من الـDOM بالكامل (`before: 1 aside`, `open: 2 asides (319×812)`, `after: الدرج غير موجود`). كان التأكيد يستخدم `aside:visible` العام، فالتقط عنصر **محتوى** داخل الشريحة `<aside class="l46-note">` (312×86) وعدّه «درجًا مفتوحًا». **ليس انحدارًا في التطبيق ولا علاقة له بالتعديل.**
   - **التصحيح (في السكربت فقط):** صار الفحص يبحث عن `<aside class="flex h-full flex-col">` **داخل حاوية `position: fixed`** بعرض > 200 وارتفاع > 300 — أي الدرج تحديدًا. وشدّدت أيضًا محدِّدات السكة إلى `div.w-72 aside:visible nav button` والدرج إلى `div.fixed aside:visible nav button` لتفادي أي `<aside>` داخل المحتوى.
   - **الإعادة: 139/139**، ثم تشغيل تأكيد ثانٍ: **139/139**. لم يُغيَّر أي كود تطبيقي.
   - **ملاحظة شفافية:** بعد التصحيح أضفت تأكيدًا إضافيًا (`contentAside >= 0`) ثم **حذفته** لأنه تأكيد تافه (tautology) يزيد العدّاد دون قيمة؛ العدد النهائي 139 لا يتضمنه.
2. **`audit-lesson46/47/48-browser.mjs` تُرجع `exit code = 1`** رغم طباعة «passed … 0 failures». هذا **سلوك السكربت الموروث نفسه قبل التعديل** (ينتهي بـ`process.exit(1)` لمسار «Intentional failed requests»)، وليس إخفاقًا؛ تسجيله هنا صريحًا لا يُعاد تصنيفه.
3. **`npm run build` و`audit:lesson62-structures`:** نجاح، لا تحذيرات جديدة.
4. **حفظ لقطة تدقيق التشغيل العام:** بعد `audit-runtime-all-lessons --lessons=46,47,48` استُعيد `docs/runtime-audit/{report.json,summary.md}` عبر `git checkout --` كي لا تُستبدل لقطة الـ62 درسًا (124 سناريو، `2026-11-22`) بتقرير جزئي من 3 دروس. **تم التحقق بعد الاستعادة: `scenarios = 124`.**
5. **الخطوط في اللقطات/القياسات:** لم يُثبَّت أي اعتماد جديد ولم يُعدَّل `package.json`/`package-lock.json` (بخلاف الدفعات 4–9 التي ثبّتت `@fontsource/noto-sans-arabic` مؤقتًا). استُخدمت حزم موجودة أصلًا في lockfile (`@fontsource/changa` للعربية، `rubik` للاتينية، `noto-color-emoji`). تبقى خطوط Google محجوبة بيئيًا (`ERR_FAILED`) ونقص بعض محارف emoji قصورًا بيئيًا معروفًا، ولا يدلّان على بيئة إنتاجية.
6. **انحراف سكربت القياس الأول (تشخيصي، خارج الريبو):** سكربت `/tmp` المساعد قرأ `railSubColor` بخطأ محدِّد في مرحلة التحليل السابقة؛ صُحّح قبل القياس النهائي، والأرقام أعلاه من السكربت الملتزَم داخل الريبو.

## 6) الإخفاقات الموروثة (لم تتغير — خارج النطاق)

خط أساس TS 309/310 في 23 ملفًا؛ خطوط Google محجوبة بيئيًا؛ 4 ثغرات تبعيات من `npm ci` (1 منخفضة + 3 مرتفعة)؛ `audit-lesson35.mjs` 386/387 (توقيت lazy في jsdom)؛ `audit-final-test(-coverage)` exit 1؛ `nav-lock-browser-lesson44-selector`؛ `audit-render-direction` 1/1474 (غياب `data.ts` في 53/57–60)؛ `exit 1` الموروث في `audit-lesson46/47/48-browser.mjs`. **إخفاقات جديدة من هذا العمل: 0.**

## 7) الأدلة

- `docs/fix5-visual-batch10/precheck-before.json` · `precheck-after.json` (القياس الخام + ملخص الفروق + المؤشرات البنيوية).
- `docs/fix5-visual-batch10/lesson{1,46,47,48}-{desktop,mobile}-{before,after}.png` (16 لقطة).
  - الدرس 1 (المرجع): لقطات before/after متطابقة **باليوم** (إثبات عدم الانحراف).
  - الدروس 46/47/48: تغيّر مرئي مقصود في لوح الخلفية فقط؛ الهويات والتدرّجات والشبكات والرسوم والسكة والشريط باقية.
- **لم تُستبدل** أدلة الدفعات السابقة (`docs/fix5-visual/`، `docs/fix5-visual-batch8/`، `docs/fix5-visual-batch9/`) — مجلد الدفعة 10 منفصل.

## 8) القيود وما بعد الدفعة

- **فُتح PR واحد جاهز للمراجعة (غير مسودة) من هذا الفرع؛ لم يُدمج ولم يُحذف الفرع.** لا دفعة جديدة قبل تأكيد صريح.
- المرشح التالي بحسب تدقيق المرحلة 2: **الدرس 51** ثم **56/60/62** (رمز `rootBg` واحد) — لكن 60 و62 لهما خلفية جذر **شفافة** يوفّرها CSS الدرس، و62 **بلا سكربت تدقيق مصدري ولا متصفحي**، فيحتاج تجهيز فحوص جديدة قبل أي تعديل. **37 و38** لهما رمزان (`rootBg` + لون سطر السكة) لكن **37 مشغول بـPR #69**.
- الدروس 1–32 تبقى داخل نطاق ملفات PR #41 المفتوح (مسودة متقادمة) — تُجنَّب حتى يُحلّ.
- 41–43 (سكة محطات) و24/27/31/32/33/34 (بنى مستقلة) خارج نطاق Fix #5؛ 28 استثناء موثّق؛ 30 موحَّدة بـOption B مع بنود §3d مستبعدة؛ 35 استثناء mobile مقصود في `src/index.css`.
