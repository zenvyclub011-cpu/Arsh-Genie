import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Brand } from "@/components/Brand";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function AuthPage({ mode = "login" }) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", mobile: "", password: "" });
  const [loading, setLoading] = useState(false);

  const onChange = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignup) {
        const u = await signup(form);
        toast.success(`Welcome, ${u.name.split(" ")[0]}!`);
        navigate(u.onboarded ? "/dashboard" : "/onboarding");
      } else {
        const u = await login(form.email, form.password);
        toast.success(`Welcome back, ${u.name.split(" ")[0]}!`);
        navigate(u.onboarded ? "/dashboard" : "/onboarding");
      }
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Image side */}
      <div className="relative hidden overflow-hidden lg:block">
        <img
          src="https://images.unsplash.com/photo-1760442903458-664c65a88b8a?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
          alt="Soft blue gradient"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/30 via-transparent to-zinc-950/40" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="font-display text-3xl font-bold leading-tight tracking-tight">
            Notes, narration and a test —<br />from one upload.
          </p>
          <p className="mt-3 text-sm text-white/80">Your AI study companion.</p>
        </div>
      </div>

      {/* Form side */}
      <div className="flex flex-col px-4 py-8 sm:px-8 lg:px-12">
        <Brand />
        <div className="my-auto mx-auto w-full max-w-md py-8 sg-fade-up">
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            {isSignup
              ? "Sign up free — start learning in seconds."
              : "Log in to continue learning."}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4" data-testid="auth-form">
            {isSignup && (
              <Field label="Full name" testid="signup-name">
                <input
                  required type="text" value={form.name} onChange={onChange("name")}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  data-testid="signup-name-input"
                />
              </Field>
            )}
            <Field label="Email" testid="auth-email">
              <input
                required type="email" value={form.email} onChange={onChange("email")}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
                data-testid="auth-email-input"
              />
            </Field>
            {isSignup && (
              <Field label="Mobile number" testid="signup-mobile">
                <input
                  required type="tel" value={form.mobile} onChange={onChange("mobile")}
                  placeholder="+91 98xxxxxxxx"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  data-testid="signup-mobile-input"
                />
              </Field>
            )}
            <Field label="Password" testid="auth-password">
              <input
                required type="password" value={form.password} onChange={onChange("password")}
                placeholder="At least 6 characters" minLength={6}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
                data-testid="auth-password-input"
              />
            </Field>

            <button
              type="submit" disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
              data-testid="auth-submit-btn"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSignup ? "Create account" : "Log in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-500">
            {isSignup ? "Already have an account? " : "New to StudyGenie? "}
            <Link
              to={isSignup ? "/login" : "/signup"}
              className="font-semibold text-blue-600 hover:underline"
              data-testid="auth-toggle-link"
            >
              {isSignup ? "Log in" : "Create one"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

const Field = ({ label, children, testid }) => (
  <label className="block" data-testid={`field-${testid}`}>
    <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">{label}</span>
    {children}
  </label>
);
