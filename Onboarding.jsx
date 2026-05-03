import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Brand } from "@/components/Brand";
import { toast } from "sonner";
import { ArrowRight, Check, Loader2 } from "lucide-react";

const GRADES = ["Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12", "College"];
const SUBJECT_GROUPS = [
  {
    label: "Core",
    items: ["Math", "English", "Hindi", "General Knowledge", "Computer Science", "Environmental Science"],
  },
  {
    label: "Science stream",
    items: ["Physics", "Chemistry", "Biology", "Science", "Biotechnology"],
  },
  {
    label: "Commerce stream",
    items: ["Accountancy", "Business Studies", "Economics", "Statistics", "Entrepreneurship"],
  },
  {
    label: "Humanities / Arts stream",
    items: ["History", "Geography", "Political Science", "Sociology", "Psychology", "Philosophy", "Home Science", "Fine Arts"],
  },
  {
    label: "Languages",
    items: ["Sanskrit", "Urdu", "French", "Spanish", "German", "English Literature", "Hindi Literature"],
  },
  {
    label: "Other",
    items: ["Physical Education", "Music", "Informatics Practices", "Engineering Graphics", "Legal Studies"],
  },
];
const SUBJECTS = SUBJECT_GROUPS.flatMap((g) => g.items);

export default function Onboarding() {
  const { user, onboard } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [grade, setGrade] = useState(user?.grade || "");
  const [subjects, setSubjects] = useState(user?.subjects || []);
  const [loading, setLoading] = useState(false);

  const toggleSubject = (s) =>
    setSubjects((arr) => (arr.includes(s) ? arr.filter((x) => x !== s) : [...arr, s]));

  const finish = async () => {
    if (!grade) return toast.error("Please pick your grade");
    if (subjects.length === 0) return toast.error("Pick at least one subject");
    setLoading(true);
    try {
      await onboard({ grade, subjects });
      toast.success("You're all set!");
      navigate("/dashboard");
    } catch (e) {
      toast.error("Could not save — try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-zinc-100 px-6 py-5">
        <Brand />
      </header>

      <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
            <span className={step >= 0 ? "text-blue-600" : ""}>1. Grade</span>
            <span>•</span>
            <span className={step >= 1 ? "text-blue-600" : ""}>2. Subjects</span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: step === 0 ? "50%" : "100%" }} />
          </div>
        </div>

        {step === 0 && (
          <div className="sg-fade-up">
            <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Hey {user?.name?.split(" ")[0] || "there"}, what's your class?
            </h1>
            <p className="mt-2 text-sm text-zinc-500">Helps us tune answers to your level.</p>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {GRADES.map((g) => (
                <button
                  key={g}
                  onClick={() => setGrade(g)}
                  className={`rounded-2xl border px-4 py-4 text-sm font-semibold transition-all ${
                    grade === g
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                  }`}
                  data-testid={`grade-${g.replace(/\s+/g, "-").toLowerCase()}`}
                >
                  {g}
                </button>
              ))}
            </div>

            <button
              onClick={() => grade ? setStep(1) : toast.error("Pick a grade")}
              className="mt-10 inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-blue-700"
              data-testid="onboarding-next-btn"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="sg-fade-up">
            <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Pick your subjects
            </h1>
            <p className="mt-2 text-sm text-zinc-500">Choose any that apply. You can change this later.</p>

            <div className="mt-8 space-y-6">
              {SUBJECT_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">{group.label}</p>
                  <div className="flex flex-wrap gap-2.5">
                    {group.items.map((s) => {
                      const active = subjects.includes(s);
                      return (
                        <button
                          key={s}
                          onClick={() => toggleSubject(s)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                            active
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                          }`}
                          data-testid={`subject-${s.replace(/\s+/g, "-").toLowerCase()}`}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 flex gap-3">
              <button
                onClick={() => setStep(0)}
                className="rounded-full border-2 border-zinc-200 px-6 py-3.5 text-sm font-semibold text-zinc-700 hover:border-zinc-300"
                data-testid="onboarding-back-btn"
              >
                Back
              </button>
              <button
                onClick={finish} disabled={loading}
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                data-testid="onboarding-finish-btn"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Finish
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
