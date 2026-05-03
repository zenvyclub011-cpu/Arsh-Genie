import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export const Brand = ({ to = "/" }) => (
  <Link to={to} className="flex items-center gap-2 group" data-testid="brand-link">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-white shadow-sm transition-transform group-hover:scale-105">
      <Sparkles className="h-5 w-5" strokeWidth={2.5} />
    </span>
    <span className="font-display text-xl font-extrabold tracking-tight text-zinc-950">
      Study<span className="text-blue-600">Genie</span>
    </span>
  </Link>
);
