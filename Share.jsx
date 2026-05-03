import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import axios from "axios";
import { Brand } from "@/components/Brand";
import { renderBold } from "@/lib/md";
import { Loader2, Play, Pause, Headphones, Sparkles, ArrowRight } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

/* tiny markdown renderer — duplicated (no shared component) to keep Share bundle small */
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
              <span dangerouslySetInnerHTML={{ __html: renderBold(b) }} />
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

export default function Share() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const token = params.get("t");

  const [chapter, setChapter] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    axios.get(`${BACKEND_URL}/api/public/chapters/${id}?t=${encodeURIComponent(token || "")}`)
      .then((r) => setChapter(r.data))
      .catch(() => setError("This share link is invalid or has expired."))
      .finally(() => setLoading(false));
  }, [id, token]);

  const toggle = () => {
    if (!audioRef.current) return;
    playing ? audioRef.current.pause() : audioRef.current.play();
  };
  const onTime = () => {
    if (!audioRef.current) return;
    const { currentTime, duration } = audioRef.current;
    if (duration) setProgress((currentTime / duration) * 100);
  };

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-zinc-400"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (error || !chapter) {
    return (
      <div className="min-h-screen bg-white">
        <header className="border-b border-zinc-100 px-6 py-5"><Brand /></header>
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <p className="font-display text-2xl font-bold text-zinc-950">Link not available</p>
          <p className="mt-2 text-sm text-zinc-500">{error || "Please check the link you received."}</p>
          <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
            Go to StudyGenie <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const audio = chapter.audio_en || chapter.audio_hi;

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-zinc-200/70 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
        <Brand />
        <Link
          to="/signup"
          className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          data-testid="share-cta-signup"
        >
          <Sparkles className="h-4 w-4" /> Make your own
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Shared study pack</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl" data-testid="share-title">
          {chapter.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">Read-only — no login needed.</p>

        {audio && (
          <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
                <Headphones className="h-4 w-4" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Listen</p>
                <p className="truncate text-sm font-medium text-zinc-900">Friendly teacher explanation</p>
              </div>
              <button
                onClick={toggle}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-600 text-white hover:bg-blue-700"
                data-testid="share-audio-toggle"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
              </button>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <audio
              ref={audioRef}
              src={audio}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => { setPlaying(false); setProgress(0); }}
              onTimeUpdate={onTime}
              preload="metadata"
            />
          </div>
        )}

        <div className="mt-6 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10">
          <div className="prose prose-zinc max-w-none">{renderMarkdown(chapter.notes_markdown)}</div>
        </div>

        <div className="mt-10 rounded-3xl border border-blue-100 bg-blue-50/60 p-6 text-center">
          <p className="font-display text-xl font-bold text-zinc-950">Want your own chapter in 30s?</p>
          <p className="mt-1 text-sm text-zinc-600">Upload a PDF or paste any text — get notes, voice explanation &amp; a 3-level test.</p>
          <Link
            to="/signup"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            data-testid="share-signup-btn"
          >
            Start Studying <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
