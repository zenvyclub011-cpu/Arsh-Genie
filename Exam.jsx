import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/lib/api";
import { Brand } from "@/components/Brand";
import {
  Loader2, X, Timer as TimerIcon, AlertCircle, CheckCircle2,
  XCircle, Play,
} from "lucide-react";
import { toast } from "sonner";

const COUNT_OPTIONS = [5, 10, 15];

export default function Exam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [chapter, setChapter] = useState(null);
  const [loading, setLoading] = useState(true);

  // pre-start config
  const [count, setCount] = useState(10);
  const [started, setStarted] = useState(false);

  // runtime state
  const [pool, setPool] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    api.get(`/chapters/${id}`).then((r) => setChapter(r.data))
      .catch(() => toast.error("Chapter not found"))
      .finally(() => setLoading(false));
  }, [id]);

  // Use exam_questions if present, otherwise fallback to learn_questions MCQs
  const availablePool = useMemo(() => {
    if (!chapter) return [];
    const primary = (chapter.exam_questions || []).filter((q) => q.type === "mcq");
    if (primary.length) return primary;
    return (chapter.questions || []).filter((q) => q.type === "mcq");
  }, [chapter]);

  const start = () => {
    const shuffled = [...availablePool].sort(() => Math.random() - 0.5);
    const picked = shuffled.slice(0, Math.min(count, shuffled.length));
    setPool(picked);
    setAnswers({});
    setSubmitted(false);
    setSecondsLeft(picked.length * 60); // 1 min per question
    setStarted(true);
  };

  useEffect(() => {
    if (!started || submitted) return;
    if (secondsLeft <= 0) { setSubmitted(true); return; }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, submitted, started]);

  const score = submitted
    ? pool.reduce((acc, q, i) => (answers[i] === q.answer ? acc + 1 : acc), 0)
    : 0;
  const pct = pool.length ? Math.round((score / pool.length) * 100) : 0;

  const weakAreas = submitted
    ? pool.map((q, i) => ({ q, i, correct: answers[i] === q.answer }))
           .filter((x) => !x.correct).slice(0, 5)
    : [];

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const lowTime = secondsLeft > 0 && secondsLeft < 60;

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-zinc-400"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }
  if (!chapter) return null;

  /* ----- Pre-start config screen ----- */
  if (!started) {
    return (
      <div className="min-h-screen bg-white">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 sm:px-8">
          <Brand />
          <button
            onClick={() => navigate(`/results/${id}`)}
            className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100"
            data-testid="exam-exit-btn" title="Exit"
          ><X className="h-4 w-4" /></button>
        </header>
        <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Exam mode</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl" data-testid="exam-title">
            {chapter.title}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            A timed mock test with analytical questions — 1 minute per question. You'll see your score and answer key at the end.
          </p>

          <div className="mt-8 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">How many questions?</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {COUNT_OPTIONS.map((n) => {
                const disabled = n > availablePool.length;
                return (
                  <button
                    key={n}
                    disabled={disabled}
                    onClick={() => setCount(n)}
                    className={`rounded-2xl border px-4 py-5 text-center transition ${
                      count === n
                        ? "border-blue-600 bg-blue-50"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
                    data-testid={`exam-count-${n}`}
                  >
                    <p className="font-display text-2xl font-bold text-zinc-950">{n}</p>
                    <p className="mt-1 text-xs text-zinc-500">{n} min</p>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-zinc-500">{availablePool.length} questions available for this chapter.</p>

            <div className="mt-6 grid gap-2 rounded-2xl bg-zinc-50/80 p-4 text-sm text-zinc-600">
              <p className="flex items-center gap-2"><TimerIcon className="h-4 w-4 text-blue-600" /> 1 minute per question</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Full answer key with explanations after submission</p>
              <p className="flex items-center gap-2"><AlertCircle className="h-4 w-4 text-rose-600" /> Incorrect answers highlighted + weak-area list</p>
            </div>

            <button
              onClick={start}
              disabled={availablePool.length === 0}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
              data-testid="exam-start-btn"
            >
              <Play className="h-4 w-4" /> Start Exam Mode
            </button>
          </div>
        </main>
      </div>
    );
  }

  /* ----- Running / submitted screen ----- */
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
        <Brand />
        <div
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${
            submitted ? "bg-zinc-100 text-zinc-900"
              : lowTime ? "bg-rose-50 text-rose-600 animate-pulse"
              : "bg-zinc-100 text-zinc-900"
          }`}
          data-testid="exam-timer"
        >
          <TimerIcon className="h-4 w-4" /> {submitted ? "Done" : `${mm}:${ss}`}
        </div>
        <button
          onClick={() => navigate(`/results/${id}`)}
          className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100"
          data-testid="exam-exit-btn" title="Exit"
        ><X className="h-4 w-4" /></button>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Exam mode</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">{chapter.title}</h1>
        <p className="mt-1 text-sm text-zinc-500">{pool.length} questions · {pool.length} minutes</p>

        {submitted && (
          <div className="mt-8 rounded-3xl border border-blue-100 bg-blue-50/60 p-6 sm:p-8" data-testid="exam-summary">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-600 text-white">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Final score</p>
                <p className="font-display text-3xl font-bold text-zinc-950" data-testid="exam-score">
                  {score} / {pool.length} <span className="text-sm font-semibold text-zinc-500">· {pct}%</span>
                </p>
              </div>
            </div>
            {weakAreas.length > 0 && (
              <div className="mt-6">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" /> Weak areas
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-zinc-700" data-testid="weak-areas">
                  {weakAreas.map((w) => (
                    <li key={w.i} className="flex gap-2">
                      <span className="text-rose-500">•</span>
                      <span className="line-clamp-2">{w.q.question}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                onClick={() => navigate(`/results/${id}`)}
                className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                data-testid="exam-back-results-btn"
              >Review notes &amp; levels</button>
              <button
                onClick={() => { setStarted(false); setSubmitted(false); setAnswers({}); }}
                className="rounded-full border-2 border-zinc-200 px-5 py-2.5 text-sm font-semibold text-zinc-900 hover:border-zinc-300"
                data-testid="exam-retry-btn"
              >Retake exam</button>
            </div>
          </div>
        )}

        <ol className="mt-8 space-y-7">
          {pool.map((q, i) => (
            <li key={i} className="border-b border-zinc-100 pb-7 last:border-b-0 last:pb-0" data-testid={`exam-q-${i}`}>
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
                            type="radio" name={`eq-${i}`} disabled={submitted}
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
                  {submitted && (
                    <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 text-sm">
                      <p className="font-semibold text-zinc-900">
                        Correct answer: <span className="font-normal text-zinc-700">{q.answer}</span>
                      </p>
                      {q.explanation && (
                        <p className="mt-1 text-zinc-600">
                          <span className="font-semibold text-blue-600">Why:</span> {q.explanation}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        {!submitted && (
          <button
            onClick={() => setSubmitted(true)}
            className="mt-10 inline-flex items-center justify-center rounded-full bg-blue-600 px-7 py-4 text-sm font-semibold text-white hover:bg-blue-700"
            data-testid="exam-submit-btn"
          >Finish exam</button>
        )}
      </main>
    </div>
  );
}
