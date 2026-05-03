import { useRef, useState, useEffect } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { Pause, Play, Headphones, Loader2 } from "lucide-react";

/** Inline minimal voice player. Generates EN or HI audio on demand. */
export default function VoicePlayer({ chapter, setChapter, compact = false }) {
  const [lang, setLang] = useState("en");
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  const audio = lang === "en" ? chapter.audio_en : chapter.audio_hi;

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
  }, [lang]);

  const generate = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/chapters/${chapter.id}/voice`, { lang });
      setChapter((c) => ({ ...c, [lang === "en" ? "audio_en" : "audio_hi"]: data.audio }));
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Voice generation failed");
    } finally {
      setLoading(false);
    }
  };

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
  };

  const onTime = () => {
    if (!audioRef.current) return;
    const { currentTime, duration } = audioRef.current;
    if (duration) setProgress((currentTime / duration) * 100);
  };

  return (
    <div className={`rounded-2xl border border-zinc-200 bg-zinc-50/70 ${compact ? "p-4" : "p-5"}`} data-testid="inline-voice-player">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
          <Headphones className="h-4 w-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Listen to your notes</p>
          <p className="truncate text-sm font-medium text-zinc-900">Friendly teacher explanation</p>
        </div>
        <div className="inline-flex shrink-0 rounded-full bg-white p-1 ring-1 ring-zinc-200">
          <button
            onClick={() => setLang("en")}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${lang === "en" ? "bg-blue-600 text-white" : "text-zinc-600"}`}
            data-testid="lang-en-btn"
          >EN</button>
          <button
            onClick={() => setLang("hi")}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${lang === "hi" ? "bg-blue-600 text-white" : "text-zinc-600"}`}
            data-testid="lang-hi-btn"
          >हिं</button>
        </div>
      </div>

      <div className="mt-3">
        {audio ? (
          <div className="flex items-center gap-3">
            <button
              onClick={toggle}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 active:scale-95"
              data-testid="audio-play-toggle"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
            </button>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200">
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
              data-testid="audio-player"
            />
          </div>
        ) : (
          <button
            onClick={generate}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            data-testid="generate-voice-btn"
          >
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</> : <><Play className="h-4 w-4" /> Generate {lang === "en" ? "English" : "Hindi"} voice</>}
          </button>
        )}
      </div>
    </div>
  );
}
