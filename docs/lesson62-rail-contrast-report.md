# Lesson62 — إصلاح تباين عنوان الخطوة النشطة

## النطاق والحالة

- القاعدة: `5f274ba803e6d11637692d4508baed69aafd313b`، وكانت مطابقة لـ`origin/main` قبل التنفيذ.
- التعديل التطبيقي الوحيد: إضافة القاعدة المعتمدة في `src/lessons/lesson62/lesson62.css`:

```css
.lesson62 aside nav button[aria-current="step"] .l62-rail-title {
  color: inherit;
}
```

- لم تُغيّر خلفية الجذر أو بقية الألوان، ولا المكونات المشتركة أو محتوى الدرس أو التنقل أو Lesson56.
- الأدلة الجديدة محفوظة محليًا تحت `docs/lesson62-rail-contrast-evidence/`، وهي غير مشمولة في PR بسبب نطاق الملفين المعتمد. لم تُعدّل أدلة القياس السابقة غير المتتبعة تحت `fix5-batch13-before-evidence-run4/`.

## السبب الجذري

`stationLabel` في `Lesson62.tsx` يضع `.l62-rail-title` داخل زر الخطوة. القاعدة المحلية تمنح العنوان `--l62-text: #1e1b2e` مباشرة، في حين يمنح `Lesson1Shell` الزر النشط `text-white` و`bg-slate-900`. التصريح المباشر على الابن يمنع وراثة لون الزر الأبيض. يمنح Lesson62 الزر النشط `aria-current="step"`، ومن ثم القاعدة المضافة تعيد وراثة اللون للنشط فقط، دون عناوين الأقسام أو الخطوات غير النشطة.

## القياس في Chromium

Chromium 153.0.8010.0؛ بناء الإنتاج؛ `1440×900` و`375×812` مع محاكاة اللمس للجوال. استُخدمت الألوان المحسوبة وحُوّلت إلى قيم sRGB عبر canvas ثم حُسبت نسبة WCAG، مع إيقاف transitions/animations داخل جلسة القياس فقط. خلفية الزر النشط معتمة وبلا صورة، لذا لا تتطلب حساب طبقة شفافة.

| الحالة | قبل | بعد | المطلوب للنص العادي |
| --- | --- | --- | --- |
| عنوان الخطوة النشطة على كل شريحة، مكتب وجوال | `#1e1b2e` على `#0f172b` = **1.0626:1** | `#ffffff` على `#0f172b` = **17.8306:1** | ≥ 4.5:1 |
| عناوين الخطوات غير النشطة | `rgb(30,27,46)` | لم تتغير | — |
| عناوين الأقسام | `rgb(30,27,46)` | لم تتغير | — |
| الجذر | `rgba(0,0,0,0)`، بلا صورة | لم يتغير | خارج النطاق |

جرت مقارنة ألوان **37 عنوانًا غير نشط و18 عنوان قسم** في كل من الحالات النشطة الـ38، في كل مقاس، قبل/بعد. كل المقارنات نجحت. التباين بعد الإصلاح كان 17.8306:1 في الحالات الـ38 لكل مقاس، بما يشمل لون ذرية العنوان. لا تعني هذه القياسات اعتماد تباين كل عناصر الدرس.

### حالات السكة

- **Active / inactive:** نجح القياس الكامل أعلاه.
- **Hover:** أُثبت على المكتب للمحددَين. وعلى عرض الجوال أُجري اختبار إضافي في سياق يدعم الفأرة؛ اللون الأبيض للنشط والداكن لغير النشط محفوظان. لا تُنسب حالة hover إلى جهاز لمس بلا مؤشر.
- **Focus-visible:** قيست بكسلات المؤشر في الحالتين النشطة وغير النشطة بالمقاسين، وتفاصيل الحدّ وتباينه وحدود النتيجة أدناه. لم يُعدّل نمطه.
- **Disabled:** لا يوجد أي زر خطوة معطّل في السكة الفعلية (0/38). لم يُضف سلوك تعطيل.

### تحقق تباين مؤشر التركيز نفسه

استُخدم بناء الإنتاج وChromium ‏153.0.8010.0، بمكتب `1440×900` وجوال `375×812` ومعامل تكبير بكسل 1. فُتح درج الجوال، وأُبعد المؤشر عن الزر، وعُطّلت الحركات في جلسة القياس فقط. صُوّر زر الغلاف النشط `cover` وزر `s1` غير النشط قبل التركيز وبعد إدخال Tab ثم تركيز الزر؛ وتحقق `:focus-visible` في كل حالة. النمط المحسوب `outline: rgb(16, 16, 16) auto 1px` و`outline-offset: 0px`. قيست بكسلات متجاورة فعلية في منتصف كل حافة مستقيمة من لقطة التركيز، ثم حُسب تباين sRGB بمعادلة WCAG:

| المقاس / الزر | حواف العينة | حد المؤشر الداكن مع البكسل المجاور من الخارج | حد المؤشر الداكن مع البكسل المجاور من الداخل |
| --- | --- | --- | --- |
| Desktop / نشط | أعلى، أسفل، يسار، يمين | `#101010` مع `#ffffff` = **19.0281:1** | `#101010` مع `#0f172b` = **1.0672:1** |
| Mobile / نشط | أعلى، أسفل، يسار، يمين | `#101010` مع `#ffffff` = **19.0281:1** | `#101010` مع `#0f172b` = **1.0672:1** |
| Desktop / غير نشط | أعلى، أسفل، يسار، يمين | `#101010` مع `#ffffff` = **19.0281:1** | `#101010` مع `#ffffff` = **19.0281:1** |
| Mobile / غير نشط | أعلى، أسفل، يسار، يمين | `#101010` مع `#ffffff` = **19.0281:1** | `#101010` مع `#ffffff` = **19.0281:1** |

إذن الحد الداكن ملاصق في العينة لحد أبيض بتباين يتجاوز هدف **3:1** على الجوانب الأربعة في الحالات الأربع، لكن ملامسته الداخلية للزر النشط وحدها **أقل من 3:1**؛ لا ينبغي الإبلاغ عن نجاح كل زوج ألوان. هذه عينات من الحواف المستقيمة وليست فحصًا لكل بكسل عند الزوايا أو جميع الشرائح والمتصفحات. مؤشر `outline: auto` تحدده واجهة المتصفح، وWCAG 1.4.11 يستثني مؤشرات يحددها user agent ولا يعدّلها المؤلف؛ القياس هنا لا يحسم انطباق الاستثناء أو امتثال WCAG الشامل، ولم تُقَس مساحة معيار Focus Appearance ‏2.4.13 ذي المستوى AAA.

للفصل عن تباين الألوان المتجاورة أعلاه: عند مقارنة **الموضع نفسه قبل/بعد التركيز**، تغيّر بكسل داكن داخلي للزر النشط من `#0f172b` إلى `#101010` بنسبة **1.0672:1**؛ وبكسل خارجي تغيّر إلى `#101010` بنسبة **18.3882:1** أعلى، و**17.3004:1** جانبي المكتب / **17.1483:1** جانبي الجوال، و**15.3874:1** أسفل. للزر غير النشط كان تغير الأبيض إلى الداكن **19.0281:1** في كل حافة. هذه مقارنة حالات، وليست بديلاً عن تباين البكسلات المتجاورة أو إثباتًا لمتطلب المساحة.

تكررت لقطات التركيز وعدم التركيز الثماني بعد الإصلاح وكانت متطابقة بايتًا مع أول تشغيل. بُنيت نسخة معزولة من HEAD قبل الإصلاح وأعيد القياس عليها: النمط المحسوب وعينات الحواف قبل/بعد التركيز متطابقة مع الإصلاح في الحالات الأربع؛ هذا لا يعني أن كامل صور الدرس متطابق، إذ تغير لون العنوان كما هو مقصود. لا توجد `pageerror` في هذه الجولة. السجلات واللقطات والسكربت والتحليل محفوظة محليًا في `docs/lesson62-rail-contrast-evidence/focus-visible-validation/`، وليست ضمن PR؛ يشغّل `audit.mjs` على بناء الإنتاج من جذر المستودع ويكتب الصور المؤقتة إلى `/tmp`، ويحلل `analyze.py` سجلَي القاعدة والإعادة.

## نتائج التشغيل والأدلة

| البوابة | التشغيل الأول | الإعادة / الملاحظة |
| --- | --- | --- |
| Build قبل وبعد | نجاح | فحص هياكل Lesson62 ضمن البناء نجح |
| Chromium قبل | مكتب **159/159**؛ جوال **196/196** | 38/38 شريحة في كل مقاس، وتباين 1.06:1 مسجّل كخط أساس لا نجاح وصول |
| Chromium بعد | مكتب **236/236**؛ جوال **273/273** | الإعادة مطابقة: **236/236** و**273/273**؛ 38/38 شريحة بكل مقاس |
| Chromium — مؤشر على عرض الجوال | **6/6** | hover/focus؛ لمس الجوال لا يملك hover |
| Runtime المعزول للدرس 62 | **96/96**، تنقل **40/40**، Error Boundary في المقاسين | استُخدمت نسخة مؤقتة من السكربت الأصلي مع تغيير مسار المخرجات فقط؛ تقرير `docs/runtime-audit/` لم يُستبدل |
| TypeScript ratchet | **309/310**، صفر انحدارات، 23 ملفًا | خط أساس موروث |
| `npm test` / Error Boundary / Lazy Loading | **18/18** / **6/6** / **8/8** | — |
| English direction / BIDI | **1816** assertion / **59/59** | — |
| `interaction-test` / `audit:lesson-navigation` | **558/558** / **256/256** | — |
| `audit:navigation-lock` | **95 نجح، 17 فشل، exit 1** | الإعادة: النتيجة و17 رسالة الفشل نفسها؛ اختبار نسخة مؤقتة من `git archive HEAD` قبل التعديل: النتيجة و17 رسالة الفشل نفسها |

تغطي الجولة: عرض كل الشرائح دون محتوى فارغ أو Error Boundary، overflow الأفقي، اختيار السكة وإغلاق الدرج، السابق/التالي والأسهم وSpace في Lesson62، عينة تمرين، الاختبار الأصلي، تصحيح وإعادة الاختبار المشترك ذي 15 سؤالًا، أول حالة لكل من المختبرات الخمسة، وزر قفل الموقع وعدم تداخله مع التالي. هذا ليس اختبارًا شاملًا لجميع حالات المختبرات.

### السجلات واللقطات المحلية خارج PR

توجد الأدلة التالية محليًا تحت `docs/lesson62-rail-contrast-evidence/`، ولا تتوفر كملفات في PR ذي الملفين:

- بيانات قبل وبعد والإعادة: `before-first.json`، `after-first.json`، `after-repeat.json`.
- لقطات المكتب ودرج الجوال قبل وبعد: `before-first-lesson62-desktop-s3-rail.png`، `after-first-lesson62-desktop-s3-rail.png`، `before-first-lesson62-mobile-s3-rail.png`، `after-first-lesson62-mobile-s3-rail.png`.
- فحص مؤشر عرض الجوال ولقطة التركيز: `pointer-hover-after-first.json`، `after-first-mobile-focus.png`.
- Runtime المعزول: `runtime-first/summary.md`.
- سجلات قفل التنقل قبل وبعد والإعادة: `navigation-lock-static-baseline.log`، `navigation-lock-static-first.log`، `navigation-lock-static-repeat.log`.
- سكربتا القياس وسجلات البناء والبوابات محفوظة في مجلد الأدلة. لا يعيد `audit.mjs` استخدام اسم تقرير موجود؛ لإعادة خط أساس قبل التغيير يلزم بناء نسخة القاعدة، لا البناء المعدّل.

## الإخفاقات الموروثة مقابل الجديدة

- فشل Google Fonts خارجيًا بـ`ERR_CONNECTION_CLOSED` مرة في كل مقاس من تشغيلَي الجولة، مع رسالة console مقابلة. لم تُحجب الرسالة؛ طلبات التطبيق الفاشلة و`pageerror` وHTTP failures كانت صفرًا في الجولات. الخطوط البديلة مستخدمة في اللقطات.
- `audit:navigation-lock` خروج 1 مع 17 إخفاقًا و95 نجاحًا في كل تشغيل. قورِن النص حرفيًا من سطر الملخص `Navigation vs Lock-Site Regression Audit` حتى نهاية السجل باستخدام `diff -u`: القاعدة مقابل التشغيل الأول، والتشغيل الأول مقابل الإعادة، وكلاهما خروج 0 بلا فروق. القائمة الكاملة أدناه من السجل الأول، بما فيها سطور المقارنة. تتضمن السجلات أيضًا رسائل jsdom وReact قبل الملخص؛ لم تكن جزءًا من المقارنة الحرفية المذكورة.
- لا تذكر الإخفاقات الـ17 Lesson62، لكن هذا التدقيق لا يختبره ضمن قائمة الدروس الممثلة (تصل إلى 50)، لذا لا يُستنتج غياب الانحدار فيه من هذا السجل وحده. اختبار Chromium وRuntime المستقلان لدرس 62 نجحا ضمن الحالات المحددة أعلاه، بما فيها فحص زر القفل والتنقل؛ ليست هذه ضمانًا لجميع حالات الدرس.
- خط أساس TypeScript 309 مقابل 310 موروث. فجوة Space الخاصة بـLesson56 تبقى مؤجلة مستقلة وغير معالجة.
- **إخفاقات جديدة مثبتة من إصلاح CSS: صفر.** هذا لا يعني أن بوابة `audit:navigation-lock` أصبحت خضراء.

### نص إخفاقات `audit:navigation-lock` حرفيًا

```text
Navigation vs Lock-Site Regression Audit: 95 checks passed, 17 failed.
 ✕ Lesson 2 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 2: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 33 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 33: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 35 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 35: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 37 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 37: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 39 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 39: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 41 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 41: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 45 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 45: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 47 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 47: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 49 [tab=student]: renders both "التالي" and 1 visible "قفل الموقع" inside a shared normal-flow navigation bar: Lesson 49: expected 1 total lock button, found 2

2 !== 1

 ✕ Lesson 31 [tab=منطقة الاختبارات]: tab switch preserves 1 visible "قفل الموقع" button and cleans stale hosts: Lesson 31: tab button "منطقة الاختبارات" must exist
 ✕ Lesson 31 [tab=منطقة الاختبارات]: visibility & host state after transition: Lesson 31 [tab=منطقة الاختبارات]: expected 1 total lock button, got 2

2 !== 1

 ✕ Lesson 31 [tab=حلول الاختبارات]: tab switch preserves 1 visible "قفل الموقع" button and cleans stale hosts: Lesson 31: tab button "حلول الاختبارات" must exist
 ✕ Lesson 31 [tab=حلول الاختبارات]: visibility & host state after transition: Lesson 31 [tab=حلول الاختبارات]: expected 1 total lock button, got 2

2 !== 1

 ✕ Lesson 31 [tab=منطقة المعلم]: tab switch preserves 1 visible "قفل الموقع" button and cleans stale hosts: Lesson 31: tab button "منطقة المعلم" must exist
 ✕ Lesson 31 [tab=منطقة المعلم]: visibility & host state after transition: Lesson 31 [tab=منطقة المعلم]: expected 1 total lock button, got 2

2 !== 1

 ✕ Lesson 36 [tab=منطقة الطالب]: tab switch preserves 1 visible "قفل الموقع" button and cleans stale hosts: Lesson 36: tab button "منطقة الطالب" must exist
 ✕ Lesson 41: advancing a step re-docks the lock button without overlap: Lesson 41: lock host survives the step change
```

## التسليم

تغيير التطبيق مقتصر على القاعدة المعتمدة. لم يبدأ توحيد خلفية Lesson62، ولا يتضمن هذا العمل دمجًا أو حذفًا لأي فرع. القرار التالي للمالك.
