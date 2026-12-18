import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  SOURCE_SECTIONS,
  SEC,
  VERB_TABLE_27,
  EX27_V3,
  EX27_HADHAVE,
  EX27_SIMPLE_PERFECT,
  EX27_NOAH,
  EX27_ERRORS,
  EX27_ERROR_SPOTS,
  EX27_TRANSFORM,
  DETECTIVE_27,
  ORDER_27_CHALLENGE,
  BOSS_27,
  EX27_FINAL,
  TEST_27,
  TEST_27_SOLUTIONS,
  OBJECTIVES_27,
  TEACHER_PASSWORD_27,
  TEACHER_27_OVERVIEW,
  TEACHER_27_NOTES,
  TEACHER_27_SOLUTIONS,
  TEACHER_27_RUBRIC,
  TEACHER_27_MISTAKES,
  STORY_27_REQUIREMENTS,
  STORY_27_STARTER,
  TYPO_S43_Q2,
  type TestQ27,
  type Mcq27,
} from "./data";
import Lesson1Shell, { type Lesson1ShellGroup } from "../../shared/Lesson1Shell";
import { EnAr, LatinRuns } from "../../shared/bidi";
import {
  En,
  Rich,
  Frame,
  Note,
  Verdict,
  PartsLine,
  SentenceCard,
  Nub,
  PlatformTag,
  type Part,
  type RoleStyle,
  type FrameAccent,
} from "../../shared/lessonKit";
import FinalTest, { FinalTestAnswerKey } from "../../shared/finalTest";
import { FINAL_TESTS } from "../../shared/finalTestBank";
import { slides, SlideBody } from "./Steps27";

// ============================================================
// ⏪ الدرس 27 — Past Perfect — الماضي التام
// THE FLASHBACK DIRECTOR — المخرج الذي يرتّب حدثين في الماضي
//
// إعادة بناء native multi-step بمعيار الدرس 6 والدرس 29:
// - فكرة واحدة لكل خطوة · لا جدران نصوص · التفاعل هو الشرح
// - سجل المصدر (SOURCE_SECTIONS) هو المرجع الحرفي للتغطية والتدقيق
// - المناطق الأربع: الدرس (53 خطوة) | الاختبار (20 سؤالًا) | الحلول | المعلم (somer173)
// ============================================================

const ACCENT27: FrameAccent = {
  step: "bg-violet-700",
  badge: "bg-violet-100 text-violet-800",
  tip: "from-violet-800 to-indigo-800",
  shadow: "shadow-[0_14px_44px_-20px_rgba(109,40,217,0.3)]",
};

// ============================================================
// منطقة الاختبارات (Test Area) — 20 سؤالًا مستقلة
// ============================================================

export function TestArea27({ onShowSolutions }: { onShowSolutions?: () => void }) {
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [submitted, setSubmitted] = useState(false);

  const setSingle = (qn: number, optIdx: number) => {
    if (submitted) return;
    setAnswers((p) => ({ ...p, [qn]: optIdx }));
  };

  const setTf = (qn: number, val: boolean) => {
    if (submitted) return;
    setAnswers((p) => ({ ...p, [qn]: val }));
  };

  const setMulti = (qn: number, optIdx: number) => {
    if (submitted) return;
    setAnswers((p) => {
      const cur: number[] = p[qn] ?? [];
      const next = cur.includes(optIdx) ? cur.filter((x) => x !== optIdx) : [...cur, optIdx].sort((a, b) => a - b);
      return { ...p, [qn]: next };
    });
  };

  const setOrderPick = (qn: number, item: string, total: number) => {
    if (submitted) return;
    setAnswers((p) => {
      const cur: string[] = p[qn] ?? [];
      const next = cur.includes(item) ? cur.filter((x) => x !== item) : cur.length < total ? [...cur, item] : cur;
      return { ...p, [qn]: next };
    });
  };

  const setMatchPick = (qn: number, leftIdx: number, rightIdx: number) => {
    if (submitted) return;
    setAnswers((p) => {
      const cur: Record<number, number> = p[qn] ?? {};
      return { ...p, [qn]: { ...cur, [leftIdx]: rightIdx } };
    });
  };

  const setSpotPick = (qn: number, segIdx: number) => {
    if (submitted) return;
    setAnswers((p) => ({ ...p, [qn]: segIdx }));
  };

  const isQuestionAnswered = (q: TestQ27): boolean => {
    const a = answers[q.n];
    if (a === undefined) return false;
    if (q.type === "single" || q.type === "spot") return typeof a === "number";
    if (q.type === "tf") return typeof a === "boolean";
    if (q.type === "multi") return Array.isArray(a) && a.length > 0;
    if (q.type === "order") return Array.isArray(a) && a.length === q.items.length;
    if (q.type === "match") return typeof a === "object" && a !== null && Object.keys(a).length === q.left.length;
    return false;
  };

  const isQuestionCorrect = (q: TestQ27): boolean => {
    const a = answers[q.n];
    if (a === undefined) return false;
    if (q.type === "single" || q.type === "spot") return a === q.answer;
    if (q.type === "tf") return a === q.answer;
    if (q.type === "multi") {
      if (!Array.isArray(a) || a.length !== q.answer.length) return false;
      return q.answer.every((v) => a.includes(v));
    }
    if (q.type === "order") {
      if (!Array.isArray(a) || a.length !== q.answer.length) return false;
      return q.answer.every((v, i) => a[i] === v);
    }
    if (q.type === "match") {
      if (typeof a !== "object" || a === null) return false;
      return q.answer.every((rIdx, lIdx) => a[lIdx] === rIdx);
    }
    return false;
  };

  const answeredCount = TEST_27.filter(isQuestionAnswered).length;
  const allAnswered = answeredCount === TEST_27.length;

  const score = useMemo(() => {
    if (!submitted) return 0;
    return TEST_27.filter(isQuestionCorrect).length;
  }, [submitted, answers]);

  const handleSubmit = () => {
    if (!allAnswered) return;
    setSubmitted(true);
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div data-area="l27-test" className="space-y-6">
      <div className="rounded-3xl border-2 border-violet-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">📝</span>
              <h2 className="font-head text-2xl font-black text-slate-900">اختبار الدرس 27 — 20 سؤالًا</h2>
            </div>
            <p className="mt-1 text-sm font-bold text-slate-500">
              أسئلة تطبيقية جديدة تقيس فهمك العميق للماضي التام (<En>Past Perfect</En>) ولا تظهر النتيجة إلا بعد إنهاء الاختبار بالكامل.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-violet-100 px-3.5 py-1.5 text-xs font-black text-violet-800">
              أجبت عن {answeredCount} / 20
            </span>
          </div>
        </div>

        {submitted && (
          <div className="mt-6 rounded-2xl border-2 border-violet-200 bg-violet-50 p-5 text-center shadow-sm">
            <div className="text-3xl">🎉</div>
            <div className="font-head mt-1 text-2xl font-black text-violet-950">
              نتيجتك: {score} / 20
            </div>
            <div className="mt-1 text-sm font-bold text-slate-600">
              صحيح {score} · خطأ {20 - score}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {onShowSolutions && (
                <button
                  type="button"
                  onClick={onShowSolutions}
                  className="rounded-xl bg-violet-700 px-5 py-2 font-bold text-white shadow transition hover:bg-violet-800"
                >
                  عرض حلول الاختبارات
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2 font-bold text-slate-700 transition hover:bg-slate-50"
              >
                إعادة الاختبار
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {TEST_27.map((q) => {
          const isCorrect = submitted ? isQuestionCorrect(q) : undefined;
          const cardBorder = submitted
            ? isCorrect
              ? "border-emerald-300 bg-emerald-50/40"
              : "border-rose-300 bg-rose-50/40"
            : "border-slate-200 bg-white";

          return (
            <div key={q.n} data-test-q={q.n} className={`rounded-3xl border-2 p-5 transition ${cardBorder}`}>
              <div className="flex items-start gap-3">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl font-en text-sm font-black text-white ${submitted ? (isCorrect ? "bg-emerald-600" : "bg-rose-600") : "bg-violet-700"}`}>
                  {q.n}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-bold text-slate-900">{q.ar}</div>
                  {q.en && <En className="mt-1 block text-lg font-black text-violet-900">{q.en}</En>}

                  {/* Single Choice */}
                  {q.type === "single" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {q.opts.map((opt, oi) => {
                        const sel = answers[q.n] === oi;
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={submitted}
                            onClick={() => setSingle(q.n, oi)}
                            className={`rounded-xl border-2 px-3.5 py-1.5 font-en font-bold transition active:scale-95 ${
                              sel
                                ? submitted
                                  ? isCorrect
                                    ? "border-transparent bg-emerald-600 text-white"
                                    : "border-transparent bg-rose-600 text-white"
                                  : "border-slate-900 bg-slate-900 text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-700 hover:border-violet-300"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* True / False */}
                  {q.type === "tf" && (
                    <div className="mt-3 flex gap-2">
                      {[true, false].map((val) => {
                        const sel = answers[q.n] === val;
                        const label = val ? "✓ صحيح" : "✕ خطأ";
                        return (
                          <button
                            key={String(val)}
                            type="button"
                            disabled={submitted}
                            onClick={() => setTf(q.n, val)}
                            className={`rounded-xl border-2 px-4 py-1.5 font-bold transition active:scale-95 ${
                              sel
                                ? submitted
                                  ? isCorrect
                                    ? "border-transparent bg-emerald-600 text-white"
                                    : "border-transparent bg-rose-600 text-white"
                                  : "border-slate-900 bg-slate-900 text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-700 hover:border-violet-300"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Multi Select */}
                  {q.type === "multi" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {q.opts.map((opt, oi) => {
                        const cur: number[] = answers[q.n] ?? [];
                        const sel = cur.includes(oi);
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={submitted}
                            onClick={() => setMulti(q.n, oi)}
                            className={`rounded-xl border-2 px-3.5 py-1.5 font-en font-bold transition active:scale-95 ${
                              sel
                                ? submitted
                                  ? isCorrect
                                    ? "border-transparent bg-emerald-600 text-white"
                                    : "border-transparent bg-rose-600 text-white"
                                  : "border-slate-900 bg-slate-900 text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-700 hover:border-violet-300"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Ordering */}
                  {q.type === "order" && (
                    <div className="mt-3 space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {q.items.map((item, ii) => {
                          const cur: string[] = answers[q.n] ?? [];
                          const idx = cur.indexOf(item);
                          const sel = idx !== -1;
                          return (
                            <button
                              key={ii}
                              type="button"
                              disabled={submitted}
                              onClick={() => setOrderPick(q.n, item, q.items.length)}
                              className={`rounded-xl border-2 px-3 py-1.5 font-en text-xs font-bold transition active:scale-95 ${
                                sel
                                  ? submitted
                                    ? isCorrect
                                      ? "border-transparent bg-emerald-600 text-white"
                                      : "border-transparent bg-rose-600 text-white"
                                    : "border-slate-900 bg-slate-900 text-white shadow-sm"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-violet-300"
                              }`}
                            >
                              {sel && <span className="ml-1 text-violet-200">({idx + 1})</span>} {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Matching */}
                  {q.type === "match" && (
                    <div className="mt-3 space-y-2">
                      {q.left.map((l, li) => {
                        const curMap: Record<number, number> = answers[q.n] ?? {};
                        const chosenRight = curMap[li];
                        return (
                          <div key={li} className="flex flex-col gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 sm:flex-row sm:items-center sm:justify-between">
                            <En className="font-bold text-slate-900">{l}</En>
                            <div className="flex flex-wrap gap-1">
                              {q.right.map((r, ri) => {
                                const sel = chosenRight === ri;
                                return (
                                  <button
                                    key={ri}
                                    type="button"
                                    disabled={submitted}
                                    onClick={() => setMatchPick(q.n, li, ri)}
                                    className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                                      sel
                                        ? submitted
                                          ? isCorrect
                                            ? "border-transparent bg-emerald-600 text-white"
                                            : "border-transparent bg-rose-600 text-white"
                                          : "border-slate-900 bg-slate-900 text-white"
                                        : "border-slate-200 bg-white text-slate-700"
                                    }`}
                                  >
                                    <Rich text={r} />
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Spot the Error */}
                  {q.type === "spot" && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {q.segments.map((seg, si) => {
                        const sel = answers[q.n] === si;
                        return (
                          <button
                            key={si}
                            type="button"
                            disabled={submitted}
                            onClick={() => setSpotPick(q.n, si)}
                            className={`rounded-xl border-2 px-3 py-1.5 font-en text-sm font-bold transition active:scale-95 ${
                              sel
                                ? submitted
                                  ? isCorrect
                                    ? "border-transparent bg-emerald-600 text-white"
                                    : "border-transparent bg-rose-600 text-white"
                                  : "border-slate-900 bg-slate-900 text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-700 hover:border-violet-300"
                            }`}
                          >
                            {seg}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl border-2 border-violet-100 bg-white p-5 text-center">
        {!submitted ? (
          <button
            type="button"
            disabled={!allAnswered}
            onClick={handleSubmit}
            className="rounded-2xl bg-violet-700 px-10 py-3.5 text-lg font-black text-white shadow-md transition active:scale-95 hover:bg-violet-800 disabled:opacity-40"
          >
            إنهاء الاختبار
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border-2 border-slate-300 bg-white px-8 py-3 font-bold text-slate-700 transition hover:bg-slate-50"
          >
            إعادة الاختبار
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================
// حلول الاختبارات (Solutions Area)
// ============================================================

export function Solutions27({ unlocked }: { unlocked: boolean }) {
  if (!unlocked) {
    return (
      <div data-area="l27-solutions" className="rounded-3xl border-2 border-amber-200 bg-amber-50/80 p-8 text-center">
        <div className="text-4xl">🔒</div>
        <h3 className="font-head mt-2 text-xl font-black text-amber-950">حلول الاختبار مقفلة</h3>
        <p className="mt-1 text-sm font-bold text-amber-800">
          تفتح حلول الاختبار التفسيرية بعد إنهاء الاختبار وتقديمه في منطقة الاختبار، أو بفتح منطقة المعلم.
        </p>
      </div>
    );
  }

  return (
    <div data-area="l27-solutions" className="space-y-4">
      <div className="rounded-3xl border-2 border-violet-100 bg-white p-5">
        <h2 className="font-head text-2xl font-black text-slate-900">💡 الحلول التفسيرية لاختبار الدرس 27</h2>
        <p className="mt-1 text-sm font-bold text-slate-500">
          توضيح تفصيلي لسبب صحة كل إجابة مع التنبيه على الفخاخ والمفاهيم الشائعة.
        </p>
      </div>

      {TEST_27_SOLUTIONS.map((sol) => (
        <div key={sol.n} data-solution={sol.n} className="rounded-3xl border-2 border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-700 font-en text-sm font-black text-white">
              {sol.n}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="text-base font-bold text-slate-900">{sol.ar}</div>
              {sol.en && <En className="block text-lg font-black text-violet-900">{sol.en}</En>}

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
                <span className="text-xs font-black text-emerald-800">الإجابة الصحيحة:</span>
                <div className="mt-0.5 text-base font-black text-emerald-950"><Rich text={sol.answer} /></div>
              </div>

              <div className="text-sm font-semibold text-slate-700">
                <span className="font-bold text-slate-900">💡 التفسير: </span>
                <Rich text={sol.explanation} />
              </div>

              {sol.trap && (
                <div className="rounded-xl bg-amber-50 p-2.5 text-xs font-bold text-amber-900">
                  ⚠️ <span className="font-black">الفخ الشائع: </span>
                  <Rich text={sol.trap} />
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// منطقة المعلم (Teacher Area) — خلف somer173
// ============================================================

export function TeacherArea27({
  unlocked,
  onUnlockChange,
  onGoSolutions,
}: {
  unlocked: boolean;
  onUnlockChange: (u: boolean) => void;
  onGoSolutions?: () => void;
}) {
  const [pass, setPass] = useState("");
  const [err, setErr] = useState(false);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pass.trim() === TEACHER_PASSWORD_27) {
      setErr(false);
      onUnlockChange(true);
    } else {
      setErr(true);
    }
  };

  if (!unlocked) {
    return (
      <div data-area="l27-teacher" className="rounded-3xl border-2 border-violet-100 bg-white p-8 shadow-sm">
        <div className="mx-auto max-w-md text-center">
          <div className="text-4xl">🔐</div>
          <h2 className="font-head mt-2 text-2xl font-black text-slate-900">منطقة المعلم — 🔒 مقفلة</h2>
          <p className="mt-1 text-sm font-bold text-slate-500">
            أدخل كلمة مرور المعلم المعتمدة للوصول إلى الملاحظات التعليمية وسلالم التقييم وحلول الأنشطة.
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={pass}
              onChange={(e) => {
                setPass(e.target.value);
                setErr(false);
              }}
              placeholder="كلمة المرور..."
              className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-center font-mono text-lg font-bold text-slate-800 focus:border-violet-600 focus:outline-none"
            />
            {err && <div className="text-sm font-bold text-rose-600">كلمة المرور غير صحيحة. حاول مرة أخرى.</div>}
            <button
              type="submit"
              className="w-full rounded-2xl bg-violet-700 py-2.5 text-base font-bold text-white shadow transition hover:bg-violet-800"
            >
              فتح المنطقة
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div data-area="l27-teacher" className="space-y-6">
      {/* مفتاح الاختبار النهائي — داخل منطقة المعلم المفتوحة بكلمة المرور */}
      <FinalTestAnswerKey lesson={27} questions={FINAL_TESTS[27]} accent="bg-violet-700" />
      <div className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🔓</span>
            <div>
              <h2 className="font-head text-xl font-black text-emerald-950">منطقة المعلم — مفتوحة</h2>
              <div className="text-xs font-bold text-emerald-800">ملاحظات تعليمية · حلول الأنشطة · سلّم القصة</div>
            </div>
          </div>
          {onGoSolutions && (
            <button
              type="button"
              onClick={onGoSolutions}
              className="rounded-xl bg-violet-700 px-4 py-1.5 text-xs font-bold text-white shadow hover:bg-violet-800"
            >
              عرض حلول الاختبارات
            </button>
          )}
        </div>
      </div>

      {/* 1) Overview */}
      <div className="rounded-3xl border-2 border-slate-100 bg-white p-5 space-y-3">
        <h3 className="font-head text-lg font-black text-slate-900"><Rich text="Lesson Overview — نظرة عامة" /></h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-3 text-xs space-y-1">
            <span className="font-black text-slate-800">الأهداف التدريسية:</span>
            {TEACHER_27_OVERVIEW.objectives.map((o, i) => (
              <div key={i}>• <Rich text={o} /></div>
            ))}
          </div>
          <div className="rounded-2xl bg-slate-50 p-3 text-xs space-y-1">
            <span className="font-black text-slate-800">المتطلبات السابقة:</span>
            {TEACHER_27_OVERVIEW.prerequisites.map((p, i) => (
              <div key={i}>• <Rich text={p} /></div>
            ))}
          </div>
        </div>
      </div>

      {/* 2) Teaching Notes */}
      <div className="rounded-3xl border-2 border-slate-100 bg-white p-5 space-y-3">
        <h3 className="font-head text-lg font-black text-slate-900"><Rich text="Teaching Notes — ملاحظات تعليمية (16 بندًا)" /></h3>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {TEACHER_27_NOTES.map((note, i) => (
            <div key={i} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3 text-xs">
              <div className="font-black text-violet-900"><Rich text={note.head} /></div>
              <div className="mt-1 space-y-0.5 text-slate-700">
                {note.lines.map((l, li) => (
                  <div key={li}>• <Rich text={l} /></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3) Activity Solutions */}
      <div className="rounded-3xl border-2 border-slate-100 bg-white p-5 space-y-3">
        <h3 className="font-head text-lg font-black text-slate-900"><Rich text="Activity Solutions — حلول الأنشطة والتدريبات (10 أقسام)" /></h3>
        <div className="space-y-2">
          {TEACHER_27_SOLUTIONS.map((sol, i) => (
            <div key={i} className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs">
              <div className="font-black text-slate-900"><Rich text={sol.head} /></div>
              <div className="mt-1 space-y-0.5 text-slate-700">
                {sol.lines.map((l, li) => (
                  <div key={li}>• <Rich text={l} /></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4) Story Rubric */}
      <div className="rounded-3xl border-2 border-slate-100 bg-white p-5 space-y-2">
        <h3 className="font-head text-lg font-black text-slate-900"><Rich text="Story Rubric — سلّم قصة «The Mysterious Door»" /></h3>
        <div className="rounded-2xl bg-violet-50 p-3.5 text-xs font-semibold text-violet-950 space-y-1">
          {TEACHER_27_RUBRIC.lines.map((l, i) => (
            <div key={i}>✓ <Rich text={l} /></div>
          ))}
        </div>
      </div>

      {/* 5) Common Mistakes */}
      <div className="rounded-3xl border-2 border-slate-100 bg-white p-5 space-y-3">
        <h3 className="font-head text-lg font-black text-slate-900"><Rich text="Common Mistakes — الأخطاء الشائعة (8 محاور)" /></h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {TEACHER_27_MISTAKES.map((m, i) => (
            <div key={i} className="rounded-2xl border border-rose-100 bg-rose-50/50 p-3 text-xs">
              <div className="font-black text-rose-900"><Rich text={m.head} /></div>
              <div className="mt-1 space-y-0.5 text-slate-700">
                {m.lines.map((l, li) => (
                  <div key={li}>• <Rich text={l} /></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// المكون الرئيسي للدرس 27
// ============================================================

export default function Lesson27({ onExit }: { onExit?: () => void }) {
  const [tab, setTab] = useState<"lesson" | "test" | "solutions" | "teacher">("lesson");
  const [slideIdx, setSlideIdx] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [teacherUnlocked, setTeacherUnlocked] = useState(false);
  const [testUnlocked, setTestUnlocked] = useState(false);

  const curSlide = slides[slideIdx];
  const total = slides.length;
  const progress = Math.round(((slideIdx + 1) / total) * 100);

  const prev = () => setSlideIdx((i) => Math.max(0, i - 1));
  const next = () => setSlideIdx((i) => Math.min(total - 1, i + 1));

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        return;
      }
      if (tab !== "lesson" || drawer) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") next();
      else if (e.key === "ArrowRight") prev();
      else if (e.key === "Home") setSlideIdx(0);
      else if (e.key === "End") setSlideIdx(total - 1);
      else if (e.key === " ") {
        setSlideIdx((i) => Math.min(total - 1, i + 1));
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [tab, drawer, total]);

  const goToSlide = (i: number) => {
    setSlideIdx(i);
    setTab("lesson");
    setDrawer(false);
  };

  const groups = useMemo<Lesson1ShellGroup[]>(
    () => [
      {
        section: "خطوات الدرس",
        items: slides.map((s, idx) => ({
          index: idx,
          title: <LatinRuns text={s.title} />,
          mascot: s.mascot,
          navId: s.id,
        })),
      },
    ],
    []
  );

  const areaTabs = (
    <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1">
      {(
        [
          ["lesson", "📖 الدرس"],
          ["test", "📝 الاختبار"],
          ["solutions", "💡 الحلول"],
          ["teacher", "🔐 المعلم"],
        ] as const
      ).map(([t, label]) => (
        <button
          key={t}
          type="button"
          onClick={() => setTab(t)}
          aria-current={tab === t ? "page" : undefined}
          data-area-tab={t}
          className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
            tab === t
              ? "bg-slate-900 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-600"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const areaLabel =
    tab === "test"
      ? "📝 الاختبار"
      : tab === "solutions"
        ? "💡 الحلول"
        : tab === "teacher"
          ? "🔐 المعلم"
          : null;

  const headerContent = (
    <div className="flex flex-wrap items-center gap-2">
      {onExit ? (
        <button
          type="button"
          onClick={onExit}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-base shadow-sm transition hover:scale-105"
          aria-label="العودة للصفحة الرئيسية"
          title="العودة للصفحة الرئيسية"
        >
          🏠
        </button>
      ) : null}
      {areaTabs}
    </div>
  );

  return (
    <div dir="rtl" data-area="student-lesson" className="contents">
      <Lesson1Shell
        rootClassName="style-b font-body relative flex h-screen flex-col overflow-hidden bg-[#f4f6fb] text-slate-800 selection:bg-violet-200"
        rootDir="rtl"
        rootDataLesson={27}
        rootDataShell="lesson-1"
        railTitle={<LatinRuns text="الدرس 27 · Past Perfect — الماضي التام" />}
        railSubtitle={
          <span className="block text-xs font-bold text-slate-400">
            <LatinRuns text="THE FLASHBACK DIRECTOR · المخرج الذي يرتّب حدثين في الماضي" />
          </span>
        }
        itemTitleClassName="min-w-0 truncate"
        groups={groups}
        activeIndex={tab === "lesson" ? slideIdx : -1}
        onSelectStep={goToSlide}
        railAriaLabel="خطوات الدرس 27"
        markActiveStep
        isMenuOpen={drawer}
        onMenuOpenChange={(open) => (open ? setDrawer(true) : setDrawer(false))}
        headerContent={headerContent}
        progress={tab === "lesson" ? progress : 100}
        counter={tab === "lesson" ? `${slideIdx + 1}/${total}` : areaLabel ?? "الدرس 27"}
        counterDir={tab === "lesson" ? "ltr" : "rtl"}
        mainId="l27-main"
        onPrev={tab === "lesson" ? prev : () => setTab("lesson")}
        onNext={next}
        prevDisabled={tab === "lesson" && slideIdx === 0}
        nextDisabled={tab === "lesson" && slideIdx === total - 1}
        showNext={tab === "lesson"}
        prevLabel={tab === "lesson" ? "→ السابق" : "← العودة إلى الدرس"}
        nextLabel="التالي ←"
        navAriaLabel={areaLabel ?? undefined}
      >
        {tab === "lesson" ? (
          <div data-area="student-lesson" className="space-y-4">
            {/* Mobile index row: quick access to the shell drawer + position chip */}
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm lg:hidden">
              <button
                type="button"
                onClick={() => setDrawer(true)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700"
              >
                ☰ الفهرس
              </button>
              <span data-slide-counter className="text-xs font-black text-violet-800">
                خطوة {slideIdx + 1} من {total}
              </span>
            </div>
            <Frame
              mascot={curSlide.mascot}
              step={curSlide.step}
              badge={curSlide.section}
              title={curSlide.title}
              lead={curSlide.lead}
              tip={curSlide.tip}
              accent={ACCENT27}
              sourceTag={curSlide.sourceTag}
            >
              <SlideBody id={curSlide.id} onGoTest={() => setTab("test")} />
            </Frame>
            {slideIdx === total - 1 && (
              <FinalTest
                lesson={27}
                questions={FINAL_TESTS[27]}
                accent="bg-violet-700"
                onGoTeacher={() => setTab("teacher")}
              />
            )}
          </div>
        ) : tab === "test" ? (
          <div data-area="l27-test" className="lesson-content-container">
            <TestArea27 onShowSolutions={() => setTab("solutions")} />
          </div>
        ) : tab === "solutions" ? (
          <div data-area="l27-solutions" className="lesson-content-container">
            <Solutions27 unlocked={testUnlocked || teacherUnlocked} />
          </div>
        ) : (
          <div data-area="l27-teacher" className="lesson-content-container">
            <TeacherArea27
              unlocked={teacherUnlocked}
              onUnlockChange={setTeacherUnlocked}
              onGoSolutions={() => setTab("solutions")}
            />
          </div>
        )}
      </Lesson1Shell>
    </div>
  );
}
