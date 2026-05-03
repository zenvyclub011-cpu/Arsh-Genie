import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { toast } from "sonner";
import { ArrowLeft, FileText, Sparkles, Upload as UploadIcon, Loader2 } from "lucide-react";

const LOADING_MESSAGES = [
  "Reading your chapter...",
  "Highlighting key concepts...",
  "Writing detailed notes with examples...",
  "Designing the learn test...",
  "Crafting 3 difficulty levels (Starter, Genius, Thinker)...",
  "Preparing a separate exam pool...",
  "Almost ready...",
];

export default function Upload() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("text");
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msgIdx, setMsgIdx] = useState(0);

  const startMessageRotation = () => {
    let i = 0;
    const id = setInterval(() => {
      i = (i + 1) % LOADING_MESSAGES.length;
      setMsgIdx(i);
    }, 2200);
    return id;
  };

  const submit = async () => {
    if (mode === "text" && text.trim().length < 30) {
      return toast.error("Please paste at least a few sentences (30+ chars)");
    }
    if (mode === "pdf" && !file) {
      return toast.error("Please choose a PDF file");
    }
    setLoading(true);
    const rotId = startMessageRotation();
    try {
      let chapter;
      if (mode === "text") {
        const { data } = await api.post("/chapters", { title: title || null, text });
        chapter = data;
      } else {
        const fd = new FormData();
        fd.append("file", file);
        if (title) fd.append("title", title);
        const { data } = await api.post("/chapters/upload-pdf", fd, {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 180000,
        });
        chapter = data;
      }
      toast.success("Your study pack is ready!");
      navigate(`/results/${chapter.id}`);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(
        typeof detail === "string"
          ? detail.length > 140 ? detail.slice(0, 140) + "…" : detail
          : "Generation failed. Please try again in a moment."
      );
    } finally {
      clearInterval(rotId);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <TopNav />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <button
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900"
          data-testid="upload-back-btn"
        >
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </button>

        <div className="mt-5 sg-fade-up">
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Upload a chapter
          </h1>
          <p className="mt-2 text-sm text-zinc-500">PDF or paste text — we'll handle the rest.</p>
        </div>

        {loading ? (
          <div className="mt-12 grid place-items-center rounded-3xl border border-zinc-200 bg-zinc-50/40 px-6 py-20 text-center" data-testid="upload-loading">
            <div className="relative">
              <div className="grid h-20 w-20 place-items-center rounded-3xl bg-blue-600 text-white sg-pulse">
                <Sparkles className="h-9 w-9" strokeWidth={2.2} />
              </div>
            </div>
            <p className="mt-8 font-display text-2xl font-bold text-zinc-950">Generating your study material...</p>
            <p className="mt-3 text-sm text-zinc-500" data-testid="upload-loading-msg">{LOADING_MESSAGES[msgIdx]}</p>
            <div className="mt-6 flex gap-1.5">
              {LOADING_MESSAGES.map((_, i) => (
                <span key={i} className={`h-1 w-8 rounded-full ${i <= msgIdx ? "bg-blue-600" : "bg-zinc-200"}`} />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Mode toggle */}
            <div className="mt-8 inline-flex rounded-full bg-zinc-100 p-1">
              <button
                onClick={() => setMode("text")}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${mode === "text" ? "bg-white text-blue-600 shadow-sm" : "text-zinc-600"}`}
                data-testid="mode-text-btn"
              >Paste text</button>
              <button
                onClick={() => setMode("pdf")}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${mode === "pdf" ? "bg-white text-blue-600 shadow-sm" : "text-zinc-600"}`}
                data-testid="mode-pdf-btn"
              >Upload PDF</button>
            </div>

            <div className="mt-6 space-y-5 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Title (optional)</span>
                <input
                  type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Photosynthesis"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  data-testid="upload-title-input"
                />
              </label>

              {mode === "text" ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Chapter text</span>
                  <textarea
                    value={text} onChange={(e) => setText(e.target.value)}
                    placeholder="Paste your chapter content here — at least a paragraph or two for best results."
                    rows={12}
                    className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm leading-relaxed outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
                    data-testid="upload-text-input"
                  />
                  <p className="mt-1.5 text-xs text-zinc-500">{text.length} characters</p>
                </label>
              ) : (
                <label className="block cursor-pointer">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">PDF file</span>
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50/50 p-10 text-center transition-colors hover:border-blue-400">
                    {file ? (
                      <>
                        <FileText className="h-8 w-8 text-blue-600" />
                        <p className="mt-3 text-sm font-semibold text-zinc-950" data-testid="upload-pdf-filename">{file.name}</p>
                        <p className="mt-1 text-xs text-zinc-500">{(file.size / 1024).toFixed(0)} KB · click to change</p>
                      </>
                    ) : (
                      <>
                        <UploadIcon className="h-8 w-8 text-zinc-400" />
                        <p className="mt-3 text-sm font-semibold text-zinc-700">Click to choose a PDF</p>
                        <p className="mt-1 text-xs text-zinc-500">Max 10 MB</p>
                      </>
                    )}
                    <input
                      type="file" accept="application/pdf" className="sr-only"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      data-testid="upload-pdf-input"
                    />
                  </div>
                </label>
              )}

              <button
                onClick={submit}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-7 py-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:scale-[0.98]"
                data-testid="upload-submit-btn"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Generate study pack
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
