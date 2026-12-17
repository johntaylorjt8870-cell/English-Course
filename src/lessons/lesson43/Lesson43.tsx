import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { En43, Text43, Panel43 } from "./design43";
import Lesson1Shell, { type Lesson1ShellGroup } from "../../shared/Lesson1Shell";
import { Workspace43Provider } from "./kit43";
import { SlideBody43, type TestControls43 } from "./Steps43";
import { SLIDES_43, STATIONS_43, type Slide43 } from "./slides43";

/**
 * الدرس 43 — MAY vs MIGHT
 * الهيكل مطابق للدرس 41/42: القشرة المشتركة Lesson1Shell (سكة المحطات،
 * شريط التقدم، تنقّل بالأسهم)، ومساحة الحلول تُحمّل عند الطلب فقط بعد
 * تسجيل محاولة في التقييم.
 */
export default function Lesson43({ onExit }: { onExit?: () => void }) {
  return (
    <Workspace43Provider>
      <LessonShell43 onExit={onExit} />
    </Workspace43Provider>
  );
}

function LessonShell43({ onExit }: { onExit?: () => void }) {
  const [index, setIndex] = useState(0);
  const [menu, setMenu] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [graded, setGraded] = useState<{ score: number; total: number } | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const total = SLIDES_43.length;
  const slide = SLIDES_43[index];
  const station = STATIONS_43.find((item) => item.id === slide.station) ?? STATIONS_43[0];
  const progress = ((index + 1) / total) * 100;

  const go = useMemo(
    () => ({
      next: () => setIndex((value) => Math.min(value + 1, total - 1)),
      prev: () => setIndex((value) => Math.max(value - 1, 0)),
    }),
    [total],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (menu) return;
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (target?.isContentEditable) return;
      if (event.key === "ArrowLeft") go.next();
      if (event.key === "ArrowRight") go.prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, menu]);

  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0 });
    if (!/jsdom/i.test(navigator.userAgent)) {
      document.getElementById("l43-title")?.focus({ preventScroll: true });
    }
  }, [index]);

  const testControls: TestControls43 = {
    answers,
    submitted,
    graded,
    onChange: (key, value) => {
      if (!submitted) setAnswers((current) => ({ ...current, [key]: value }));
    },
    onSubmit: (result) => {
      setGraded(result);
      setSubmitted(true);
      const target = SLIDES_43.findIndex((item) => item.id === "test-result");
      if (target >= 0) setIndex(target);
    },
    onReset: () => {
      setAnswers({});
      setSubmitted(false);
      setGraded(null);
    },
  };

  // المحطات الواحد عشر = مجموعات السكة (كل محطة مجموعة بشرائحها).
  const groups = useMemo<Lesson1ShellGroup[]>(
    () =>
      STATIONS_43.map((stationItem) => {
        const items = SLIDES_43.map((item, i) => ({ item, i })).filter(({ item }) => item.station === stationItem.id);
        return {
          section: (
            <>
              <span aria-hidden="true">{stationItem.emoji}</span> <Text43 text={stationItem.name} /> ({items.length})
            </>
          ),
          items: items.map(({ item, i }) => ({ index: i, title: <Text43 text={item.title} />, navId: item.id })),
        };
      }),
    [],
  );

  return (
    <Lesson1Shell
      rootClassName="style-b font-body relative flex h-screen flex-col overflow-hidden bg-[#f4f6fb] text-slate-800"
      rootDir="rtl"
      rootDataLesson={43}
      rootDataShell="lesson-1"
      railTitle={
        <>
          الدرس 43 <span className="text-slate-300">·</span> <En43>MAY &amp; MIGHT</En43>
        </>
      }
      railSubtitle={<En43 className="text-xs font-semibold text-slate-500">Possibility · Uncertainty · Permission</En43>}
      groups={groups}
      activeIndex={index}
      onSelectStep={setIndex}
      onExit={onExit}
      railFooter={
        <>
          {" "}
          · {total} شريحة
        </>
      }
      railAriaLabel="محطات الدرس"
      markActiveStep
      isMenuOpen={menu}
      onMenuOpenChange={setMenu}
      headerContent={
        <>
          <Text43 text={station.name} /> <span aria-hidden="true">{"•"}</span> <Text43 text={slide.title} className="text-slate-800" />
        </>
      }
      progress={progress}
      counter={
        <bdi dir="ltr">
          {index + 1} / {total}
        </bdi>
      }
      mainId="l43-main"
      mainRef={mainRef}
      contentKey={slide.id}
      onPrev={go.prev}
      onNext={go.next}
      prevDisabled={index === 0}
      nextDisabled={index === total - 1}
    >
      <div data-slide-id={slide.id} data-slide-kind={slide.kind}>
        <SlideBody43 slide={slide} index={index} test={testControls} />
        {slide.kind === "testResult" && <SolutionsSpace submitted={submitted} />}
      </div>
    </Lesson1Shell>
  );
}

/**
 * مساحة الحلول: تُحمّل عند الطلب فقط، وتُفتح بعد تسجيل محاولة في التقييم.
 * لا تدخل حزمة الطالب الأساسية، ولا تُعرض قبل التصحيح.
 */
const LazySolutionsArea = lazy(() => import("./SolutionsArea43"));

/**
 * مساحة الحلول: تُحمّل عند الطلب فقط، وتُفتح بعد تسجيل محاولة في التقييم.
 * لا تدخل حزمة الطالب الأساسية، ولا تُعرض قبل التصحيح.
 */
function SolutionsSpace({ submitted }: { submitted: boolean }): ReactNode {
  if (!submitted) {
    return (
      <Panel43 title="الحلول محجوبة">
        <p className="text-base font-bold text-slate-700">
          <Text43 text="سجّل محاولتك في مساحة التقييم أولًا، أو افتح مساحة المعلم للمراجعة." />
        </p>
      </Panel43>
    );
  }
  return (
    <Suspense
      fallback={
        <p role="status" className="mt-4 rounded-2xl border border-slate-100 bg-white p-4 text-sm font-bold text-slate-500">
          <Text43 text="جارٍ تحميل الحلول…" />
        </p>
      }
    >
      <LazySolutionsArea />
    </Suspense>
  );
}
