import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Trophy, Loader2, ArrowLeft } from "lucide-react";

/** One-level quiz: MCQs, submit -> score + explanations, saves progress. */
export default function LevelQuiz({ level, meta, questions, chapter, setChapter, onDone }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  // Safety net: if parent ever reuses this component across levels without a key,
  // this effect resets all runtime state to a clean slate for the new level.
  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
    setSaving(false);
  }, [level]);

  const score = useMemo(() => {
    if (!submitted) return 0;
    return questions.reduce((s, q, i) => (answers[i] === q.answer ? s + 1 : s), 0);
  }, [submitted, answers, questions]);
  const total = questions.length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const passed = pct >= meta.passPct;

  const submit = async () => {
    const freshScore = questions.reduce(
      (s, q, i) => (answers[i] === q.answer ? s + 1 : s), 0,
    );
    const freshPct = total ? Math.round((freshScore / total) * 100) : 0;
    const freshPassed = freshPct >= meta.passPct;

    setSubmitted(true);
    setSaving(true);
    try {
      const { data } = await api.post(`/chapters/${chapter.id}/level-progress`, {
        level, score: freshScore, total, passed: freshPassed,
      });
      setChapter(data);
      if (freshPassed && meta.nextLabel) {
        toast.success(
          `Level Completed! You can now attempt ${meta.nextLabel} level`,
          { duration: 5000 },
        );
      } else if (freshPassed) {
        toast.success("You mastered all 3 levels! 🏆", { duration: 5000 });
      }
    } catch (e) {
      toast.error("Could not save progress");
    } finally {
      setSaving(false);
    }
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
  };

  const reset = () => { setAnswers({}); setSubmitted(false); };

  return (
    <div className="sg-fade-up" data-testid={`level-quiz-${level}`}>
      <div className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">{meta.label}</p>
            <p className="mt-1 font-display text-xl font-bold text-zinc-950">{meta.subtitle}</p>
          </div>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-700">
            Pass: {meta.passPct}%
          </span>
        </div>
      </div>

      {submitted && (
        <div className={`mb-6 rounded-2xl border p-6 ${passed ? "border-emerald-200 bg-emerald-50/60" : "border-rose-200 bg-rose-50/60"}`} data-testid={`${level}-result`}>
          <div className="flex items-center gap-3">
            <span className={`grid h-12 w-12 place-items-center rounded-2xl ${passed ? "bg-emerald-500" : "bg-rose-500"} text-white`}>
              {passed ? <Trophy className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
            </span>
            <div>
              <p className={`text-xs font-bold uppercase tracking-[0.2em] ${passed ? "text-emerald-600" : "text-rose-600"}`}>
                {passed ? "Level cleared!" : "Not quite — try again"}
              </p>
              <p className="font-display text-3xl font-bold text-zinc-950" data-testid={`${level}-score`}>
                {score}/{total} <span className="text-sm font-semibold text-zinc-500">· {pct}%</span>
              </p>
            </div>
          </div>
          {saving && <p className="mt-2 text-xs text-zinc-500">Saving progress…</p>}
          {passed && meta.nextLabel && (
            <p className="mt-3 text-sm font-medium text-emerald-700" data-testid={`${level}-unlock-msg`}>
              Level Completed! You can now attempt <strong>{meta.nextLabel}</strong> level. Tap <em>Back to levels</em> and pick it up.
            </p>
          )}
          {passed && !meta.nextLabel && (
            <p className="mt-3 text-sm font-medium text-emerald-700">
              You have completed all three levels — well done! 🏆
            </p>
          )}
        </div>
      )}

      <ol className="space-y-6">
        {questions.map((q, i) => (
          <li key={i} className="rounded-2xl border border-zinc-200 bg-white p-5" data-testid={`${level}-q-${i}`}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">{i + 1}</span>
              <div className="flex-1">
                <p className="font-medium text-zinc-950">{q.question}</p>
                <div className="mt-3 space-y-2">
                  {q.options?.map((opt) => {
                    const selected = answers[i] === opt;
                    const isCorrect = submitted && opt === q.answer;
                    const isWrong = submitted && selected && opt !== q.answer;
                    return (
                      <label
                        key={opt}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                          isCorrect ? "border-emerald-300 bg-emerald-50" :
                          isWrong ? "border-rose-300 bg-rose-50" :
                          selected ? "border-blue-600 bg-blue-50" :
                          "border-zinc-200 bg-white hover:border-zinc-300"
                        }`}
                      >
                        <input
                          type="radio" name={`${level}-q-${i}`} disabled={submitted}
                          checked={selected}
                          onChange={() => setAnswers((a) => ({ ...a, [i]: opt }))}
                          className="h-4 w-4 accent-blue-600"
                        />
                        <span className="text-zinc-800">{opt}</span>
                        {isCorrect && <CheckCircle2 className="ml-auto h-4 w-4 text-emerald-600" />}
                        {isWrong && <XCircle className="ml-auto h-4 w-4 text-rose-600" />}
                      </label>
                    );
                  })}
                </div>
                {submitted && q.explanation && (
                  <p className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 text-sm text-zinc-700">
                    <span className="font-semibold text-blue-600">Why:</span> {q.explanation}
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap gap-3">
        {!submitted ? (
          <button
            onClick={submit}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white hover:bg-blue-700"
            data-testid={`${level}-submit-btn`}
          >Submit answers</button>
        ) : (
          <>
            {!passed && (
              <button
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                data-testid={`${level}-retry-btn`}
              >Retry level</button>
            )}
            {onDone && (
              <button
                onClick={onDone}
                className="inline-flex items-center gap-2 rounded-full border-2 border-zinc-200 bg-white px-6 py-3 text-sm font-semibold text-zinc-900 hover:border-zinc-300"
                data-testid={`${level}-next-btn`}
              >
                <ArrowLeft className="h-4 w-4" /> Back to levels
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
