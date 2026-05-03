import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import api, { API } from "@/lib/api";
import { renderBold } from "@/lib/md";
import { TopNav } from "@/components/TopNav";
import VoicePlayer from "@/components/VoicePlayer";
import LevelQuiz from "@/components/LevelQuiz";
import { toast } from "sonner";
import {
  ArrowLeft, Download, ListChecks, Loader2, MessageCircle, Timer,
  FileText as FileIcon, CheckCircle2, Lock, Sparkles, Trophy, Brain, Target,
} from "lucide-react";

/* ----------- tiny markdown renderer ----------- */
const renderMarkdown = (md) => {
  if (!md) return null;
  const lines = md.split("\n");
  const blocks = [];
  let bullets = [];
  const flushBullets = (k) => {
    if (bullets.length) {
      blocks.push(
        <ul key={`ul-${k}`} className="my-3 ml-1 space-y-1.5">
          {bullets.map((b, i) => (
            <li key={i} className="flex gap-2.5 text-zinc-700">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
              <span dangerouslySetInnerHTML={{ __html: b.replace(/\*\*(.+?)\*\*/g, "<strong class='text-zinc-950'>$1</strong>") }} />
            </li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) { flushBullets(i); return; }
    if (line.startsWith("## ")) { flushBullets(i); blocks.push(<h3 key={i} className="mt-7 font-display text-xl font-bold text-zinc-950">{line.slice(3)}</h3>); }
    else if (line.startsWith("# ")) { flushBullets(i); blocks.push(<h2 key={i} className="mt-7 font-display text-2xl font-bold text-zinc-950">{line.slice(2)}</h2>); }
    else if (line.startsWith("- ") || line.startsWith("* ")) bullets.push(line.slice(2));
    else {
      flushBullets(i);
      blocks.push(<p key={i} className="my-3 leading-relaxed text-zinc-700"
        dangerouslySetInnerHTML={{ __html: renderBold(line) }} />);
    }
  });
  flushBullets("end");
  return blocks;
};

export default function Results() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [chapter, setChapter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("notes");

  useEffect(() => {
    api.get(`/chapters/${id}`)
      .then((r) => setChapter(r.data))
      .catch(() => toast.error("Chapter not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const downloadPdf = async () => {
    try {
      const token = localStorage.getItem("sg_token");
      const res = await fetch(`${API}/chapters/${id}/pdf`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `StudyGenie-${chapter.title}.pdf`;
      a.click(); URL.revokeObjectURL(url);
      toast.success("PDF downloaded");
    } catch { toast.error("Could not download PDF"); }
  };

  const shareWhatsApp = () => {
    const token = chapter.public_token;
    const shareUrl = token
      ? `${window.location.origin}/share/${chapter.id}?t=${token}`
      : window.location.href;
    const msg =
      `📘 *${chapter.title}* — my AI study pack\n\n` +
      `Here are your AI-generated study notes from StudyGenie. ` +
      `Notes, audio explanation (EN + हिं) — open without login.\n\n` +
      `${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav />
        <div className="grid place-items-center py-32 text-zinc-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </div>
    );
  }
  if (!chapter) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav />
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <p className="font-display text-2xl font-bold">Chapter not found</p>
          <Link to="/dashboard" className="mt-4 inline-block text-blue-600">Back to dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <TopNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <button
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900"
          data-testid="results-back-btn"
        >
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </button>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sg-fade-up">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Study pack</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl" data-testid="results-title">
              {chapter.title}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {new Date(chapter.created_at).toLocaleString()} · {chapter.source === "pdf" ? "PDF source" : "Pasted text"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={downloadPdf}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:border-zinc-300"
              data-testid="download-pdf-btn"
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
            <button
              onClick={shareWhatsApp}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
              data-testid="whatsapp-share-btn"
            >
              <MessageCircle className="h-4 w-4" /> Send to WhatsApp
            </button>
            <button
              onClick={() => navigate(`/exam/${id}`)}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              data-testid="start-exam-btn"
            >
              <Timer className="h-4 w-4" /> Start Exam Mode
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-8 inline-flex w-full rounded-full bg-zinc-100 p-1 sm:w-auto" data-testid="results-tabs">
          <TabBtn active={tab === "notes"} onClick={() => setTab("notes")} icon={FileIcon} label="Notes" testid="tab-notes" />
          <TabBtn active={tab === "test"} onClick={() => setTab("test")} icon={ListChecks} label="Test" testid="tab-test" />
          <TabBtn active={tab === "levels"} onClick={() => setTab("levels")} icon={Trophy} label="Levels" testid="tab-levels" />
        </div>

        <div className="mt-6">
          {tab === "notes" && (
            <NotesPanel chapter={chapter} setChapter={setChapter} />
          )}
          {tab === "test" && (
            <TestPanel questions={chapter.questions || []} />
          )}
          {tab === "levels" && (
            <LevelsPanel chapter={chapter} setChapter={setChapter} />
          )}
        </div>
      </main>
    </div>
  );
}

const TabBtn = ({ active, onClick, icon: Icon, label, testid }) => (
  <button
    onClick={onClick}
    className={`flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all sm:flex-initial ${
      active ? "bg-white text-blue-600 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
    }`}
    data-testid={testid}
  >
    <Icon className="h-4 w-4" /> {label}
  </button>
);

/* ----------- Notes tab (inline voice) ----------- */
const NotesPanel = ({ chapter, setChapter }) => (
  <div className="sg-fade-up" data-testid="notes-panel">
    <div className="mb-5">
      <VoicePlayer chapter={chapter} setChapter={setChapter} />
    </div>
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10">
      <div className="prose prose-zinc max-w-3xl">{renderMarkdown(chapter.notes_markdown)}</div>
    </div>
  </div>
);

/* ----------- Test tab (learn_questions) ----------- */
const TestPanel = ({ questions }) => {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const mcqCount = questions.filter((q) => q.type === "mcq").length;
  const score = submitted
    ? questions.reduce((s, q, i) => (q.type === "mcq" && answers[i] === q.answer ? s + 1 : s), 0)
    : 0;

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10 sg-fade-up" data-testid="test-panel">
      {submitted && (
        <div className="mb-8 rounded-2xl border border-blue-100 bg-blue-50/60 p-5" data-testid="test-result">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Your score</p>
          <p className="mt-1 font-display text-3xl font-bold text-zinc-950" data-testid="test-score">
            {score} / {mcqCount} <span className="text-sm font-semibold text-zinc-500">MCQs correct</span>
          </p>
          <p className="mt-1 text-sm text-zinc-600">Short-answer questions are self-graded — check the model answer below each.</p>
        </div>
      )}
      <ol className="space-y-7">
        {questions.map((q, i) => (
          <li key={i} className="border-b border-zinc-100 pb-7 last:border-b-0 last:pb-0" data-testid={`question-${i}`}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">{i + 1}</span>
              <div className="flex-1">
                <p className="font-medium text-zinc-950">{q.question}</p>
                {q.type === "mcq" ? (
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
                            type="radio" name={`q-${i}`} disabled={submitted}
                            checked={selected}
                            onChange={() => setAnswers((a) => ({ ...a, [i]: opt }))}
                            className="h-4 w-4 accent-blue-600"
                          />
                          <span className="text-zinc-800">{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    rows={3} disabled={submitted}
                    value={answers[i] || ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))}
                    placeholder="Type your answer..."
                    className="mt-3 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-70"
                    data-testid={`q${i}-short-answer`}
                  />
                )}
                {submitted && (
                  <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 text-sm">
                    <p className="font-semibold text-zinc-900">Answer: <span className="font-normal text-zinc-700">{q.answer}</span></p>
                    {q.explanation && <p className="mt-1.5 text-zinc-600"><span className="font-semibold text-blue-600">Why:</span> {q.explanation}</p>}
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {!submitted ? (
        <button
          onClick={() => setSubmitted(true)}
          className="mt-8 inline-flex items-center justify-center rounded-full bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white hover:bg-blue-700"
          data-testid="test-submit-btn"
        >Submit answers</button>
      ) : (
        <button
          onClick={() => { setSubmitted(false); setAnswers({}); }}
          className="mt-8 inline-flex items-center justify-center rounded-full border-2 border-zinc-200 px-7 py-3.5 text-sm font-semibold text-zinc-900 hover:border-zinc-300"
          data-testid="test-retry-btn"
        >Try again</button>
      )}
    </div>
  );
};

/* ----------- Levels tab ----------- */
const LEVEL_META = {
  starter: {
    key: "starter", label: "Level 1 · Starter", subtitle: "Basic understanding",
    icon: Sparkles, color: "blue", passPct: 60, nextLabel: "Genius",
  },
  genius: {
    key: "genius", label: "Level 2 · Genius", subtitle: "Apply the concepts",
    icon: Brain, color: "violet", passPct: 70, nextLabel: "Thinker",
  },
  thinker: {
    key: "thinker", label: "Level 3 · Thinker", subtitle: "Analytical problem-solving",
    icon: Target, color: "rose", passPct: 75, nextLabel: null,
  },
};
const LEVEL_ORDER = ["starter", "genius", "thinker"];

const LevelsPanel = ({ chapter, setChapter }) => {
  const [active, setActive] = useState(null); // null | starter | genius | thinker
  const progress = chapter.level_progress || {};
  const banks = chapter.levels || { starter: [], genius: [], thinker: [] };

  const isUnlocked = (lvl) => {
    if (lvl === "starter") return true;
    if (lvl === "genius") return !!progress.starter?.passed;
    if (lvl === "thinker") return !!progress.genius?.passed;
    return false;
  };

  const completedCount = LEVEL_ORDER.filter((l) => progress[l]?.passed).length;
  // Exact 0 / 33 / 66 / 100 to match product spec
  const overallPct = [0, 33, 66, 100][completedCount] ?? 0;

  if (active) {
    return (
      <LevelQuiz
        key={active}            /* force fresh mount: resets answers / submitted / saving */
        level={active}
        meta={LEVEL_META[active]}
        questions={banks[active] || []}
        chapter={chapter}
        setChapter={setChapter}
        onDone={() => {
          // User explicitly chose to go back — show the levels list (fresh state).
          setActive(null);
          setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 0);
        }}
      />
    );
  }

  return (
    <div className="sg-fade-up" data-testid="levels-panel">
      {/* Overall progress */}
      <div className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Your progress</p>
            <p className="mt-1 font-display text-2xl font-bold text-zinc-950" data-testid="overall-progress-text">
              {completedCount} of {LEVEL_ORDER.length} levels completed
            </p>
          </div>
          <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">{overallPct}%</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${overallPct}%` }} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LEVEL_ORDER.map((key) => {
          const meta = LEVEL_META[key];
          const p = progress[key] || {};
          const unlocked = isUnlocked(key);
          const Icon = meta.icon;
          return (
            <button
              key={key}
              onClick={() => unlocked && setActive(key)}
              disabled={!unlocked}
              className={`group text-left rounded-2xl border p-5 transition-all ${
                unlocked
                  ? "border-zinc-200 bg-white hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md cursor-pointer"
                  : "border-dashed border-zinc-200 bg-zinc-50/60 cursor-not-allowed opacity-80"
              }`}
              data-testid={`level-card-${key}`}
            >
              <div className="flex items-start justify-between">
                <span className={`grid h-11 w-11 place-items-center rounded-xl ${unlocked ? "bg-blue-600 text-white" : "bg-zinc-200 text-zinc-500"}`}>
                  {unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                </span>
                {p.passed && <CheckCircle2 className="h-5 w-5 text-emerald-500" data-testid={`${key}-passed-badge`} />}
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">{meta.label.split("·")[0].trim()}</p>
              <p className="mt-1 font-display text-lg font-bold text-zinc-950">{meta.label.split("·")[1]?.trim()}</p>
              <p className="mt-1 text-sm text-zinc-500">{meta.subtitle}</p>
              <div className="mt-4 flex items-center justify-between text-xs font-medium text-zinc-600">
                <span>{banks[key]?.length || 0} questions</span>
                <span>Pass ≥ {meta.passPct}%</span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-full rounded-full ${p.passed ? "bg-emerald-500" : "bg-blue-600"} transition-all`}
                  style={{ width: `${p.best_score || 0}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                {p.passed ? (
                  <span className="font-semibold text-emerald-600">Completed · Best {p.best_score}%</span>
                ) : p.attempts > 0 ? (
                  <span>Best {p.best_score}% · {p.attempts} {p.attempts === 1 ? "attempt" : "attempts"}</span>
                ) : unlocked ? "Not started" : `Clear ${LEVEL_META[LEVEL_ORDER[LEVEL_ORDER.indexOf(key) - 1]]?.label.split("·")[1]?.trim() || ""} to unlock`}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
