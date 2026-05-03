import { Link, useNavigate } from "react-router-dom";
import { Brand } from "./Brand";
import { useAuth } from "@/context/AuthContext";
import { Flame, LogOut, User } from "lucide-react";

export const TopNav = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Brand to={user ? "/dashboard" : "/"} />
        <div className="flex items-center gap-3">
          {user && (
            <div
              className="hidden items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-sm font-semibold text-orange-600 sm:flex"
              data-testid="streak-widget"
              title="Daily streak (coming soon)"
            >
              <Flame className="h-4 w-4" />
              {user.streak || 0} day streak
            </div>
          )}
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-zinc-200 px-3 py-1.5 text-sm sm:flex">
                <User className="h-4 w-4 text-zinc-500" />
                <span className="font-medium text-zinc-700" data-testid="nav-user-name">{user.name}</span>
              </div>
              <button
                onClick={() => { logout(); navigate("/"); }}
                className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                data-testid="logout-btn"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-zinc-700 hover:text-zinc-950"
                data-testid="nav-login-link"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
                data-testid="nav-signup-link"
              >
                Get started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
