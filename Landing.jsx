import { Link } from "react-router-dom";
import { TopNav } from "@/components/TopNav";
import { ArrowRight, FileText, Headphones, ListChecks, Sparkles, Timer, Download } from "lucide-react";

const Feature = ({ icon: Icon, title, desc, testid }) => (
  <div
    className="group rounded-2xl border border-zinc-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-8"
    data-testid={testid}
  >
    <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
      <Icon className="h-5 w-5" strokeWidth={2.2} />
    </span>
    <h3 className="font-display text-lg font-semibold text-zinc-950 sm:text-xl">{title}</h3>
    <p className="mt-2 text-sm leading-relaxed text-zinc-500">{desc}</p>
  </div>
);

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <TopNav />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-28">
          <div className="sg-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-600">
              <Sparkles className="h-3 w-3 text-blue-600" /> AI study companion
            </span>
            <h1 className="mt-6 font-display text-4xl font-black leading-[1.05] tracking-tighter text-zinc-950 sm:text-5xl lg:text-6xl">
              Turn any chapter into <span className="text-blue-600">notes, explanation &amp; test</span> instantly.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-500 sm:text-lg">
              Upload a PDF or paste a chapter. StudyGenie writes clean notes, narrates them in English &amp; Hindi,
              and quizzes you — all in seconds.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-7 py-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95"
                data-testid="hero-start-studying-btn"
              >
                Start Studying
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-zinc-200 bg-white px-7 py-4 text-sm font-semibold text-zinc-900 transition-colors hover:border-zinc-300"
                data-testid="hero-login-btn"
              >
                I already have an account
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-6 text-xs font-medium text-zinc-500">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> No credit card</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-blue-500" /> Built for students</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-blue-100 via-white to-zinc-50 blur-2xl" />
            <div className="overflow-hidden rounded-3xl border border-zinc-200 shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1604882737278-6aeefeb2c827?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"
                alt="Student studying at a clean minimalist desk"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-lg sm:block">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Average pack</p>
              <p className="mt-1 font-display text-2xl font-bold text-zinc-950">12 questions · 2 voices</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-zinc-100 bg-zinc-50/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">How it works</span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Everything you need to learn a chapter — fast.
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Feature testid="feature-notes" icon={FileText} title="Crisp notes"
              desc="Bullet-point summaries with examples that actually make sense." />
            <Feature testid="feature-voice" icon={Headphones} title="Voice explanation"
              desc="A friendly teacher voice — in English and Hindi — narrates the chapter." />
            <Feature testid="feature-test" icon={ListChecks} title="Instant test"
              desc="12 questions with explanations to check what you really learned." />
            <Feature testid="feature-exam" icon={Timer} title="Exam mode"
              desc="Timer-based mock test that highlights your weak areas at the end." />
            <Feature testid="feature-pdf" icon={Download} title="Download as PDF"
              desc="Take your notes offline with a clean, watermarked PDF." />
            <Feature testid="feature-streak" icon={Sparkles} title="Daily streaks"
              desc="Build a habit. Show up every day to keep your streak alive." />
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-100 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-sm text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
          <span>© 2026 StudyGenie. Built for curious students.</span>
          <span>Generated by StudyGenie</span>
        </div>
      </footer>
    </div>
  );
}
