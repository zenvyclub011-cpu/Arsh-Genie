import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { useAuth } from "@/context/AuthContext";
import { FilePlus, FileText, ChevronRight, Loader2, Trash2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export default function Dashboard() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchChapters = async () => {
    try {
      const { data } = await api.get("/chapters");
      setChapters(data);
    } catch {
      toast.error("Could not load chapters");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChapters();
    // Ping the streak endpoint — counts today as an active study day.
    api.post("/auth/streak-ping")
      .then((r) => {
        setUser?.(r.data);
        localStorage.setItem("sg_user", JSON.stringify(r.data));
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id, e) => {
    e.preventDefault(); e.stopPropagation();
    if (!confirm("Delete this chapter?")) return;
    try {
      await api.delete(`/chapters/${id}`);
      setChapters((arr) => arr.filter((c) => c.id !== id));
      toast.success("Deleted");
    } catch { toast.error("Failed to delete"); }
  };

  return (
    <div className="min-h-screen bg-white">
      <TopNav />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="sg-fade-up">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Dashboard</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Hi {user?.name?.split(" ")[0] || "there"} 👋
          </h1>
          <p className="mt-1 text-sm text-zinc-500">Pick up where you left off, or start a new chapter.</p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {/* Upload card */}
          <button
            onClick={() => navigate("/upload")}
            className="group relative overflow-hidden rounded-3xl border-2 border-dashed border-zinc-300 bg-gradient-to-br from-blue-50/50 via-white to-white p-8 text-left transition-all hover:border-blue-600 hover:shadow-lg sm:p-10 lg:col-span-2"
            data-testid="upload-chapter-card"
          >
            <div className="flex items-start gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-600 text-white shadow-sm transition-transform group-hover:scale-105">
                <FilePlus className="h-6 w-6" strokeWidth={2.2} />
              </span>
              <div className="flex-1">
                <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">Upload a chapter</h2>
                <p className="mt-2 max-w-md text-sm text-zinc-500">
                  Drop a PDF or paste your chapter text. We'll create notes, a voice explanation and a 12-question test in seconds.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
                  Start now <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </div>
          </button>

          {/* WhatsApp placeholder */}
          <div
            className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8"
            data-testid="whatsapp-placeholder"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <MessageCircle className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold text-zinc-950">Study via WhatsApp</h3>
            <p className="mt-1.5 text-sm text-zinc-500">Send chapters and receive notes — straight in WhatsApp. Coming soon.</p>
            <button
              disabled
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-500"
            >
              Notify me
            </button>
          </div>
        </div>

        {/* History */}
        <div className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-950">Your chapters</h2>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500" data-testid="chapters-count">
              {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"}
            </span>
          </div>

          {loading ? (
            <div className="mt-6 flex items-center justify-center rounded-2xl border border-zinc-200 py-16 text-zinc-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : chapters.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 py-12 text-center">
              <p className="text-sm font-medium text-zinc-600">No chapters yet</p>
              <p className="mt-1 text-xs text-zinc-500">Upload your first chapter to get started.</p>
            </div>
          ) : (
            <ul className="mt-6 space-y-2.5" data-testid="chapters-list">
              {chapters.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/results/${c.id}`}
                    className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-5"
                    data-testid={`chapter-item-${c.id}`}
                  >
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${c.source === "pdf" ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"}`}>
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-zinc-950">{c.title}</p>
                      <p className="text-xs text-zinc-500">
                        {new Date(c.created_at).toLocaleString()} · {c.source === "pdf" ? "PDF" : "Text"}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDelete(c.id, e)}
                      className="grid h-9 w-9 place-items-center rounded-full text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                      data-testid={`delete-chapter-${c.id}`}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <ChevronRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
