import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Logo } from "./ui";

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-ink-800 text-white" : "text-slate-400 hover:text-white"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-ink-800 bg-ink-950/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-6 px-4">
        <Link to="/"><Logo /></Link>
        <nav className="hidden items-center gap-1 sm:flex">
          <NavLink to="/problems" className={linkClass}>Problems</NavLink>
          <NavLink to="/leaderboard" className={linkClass}>Leaderboard</NavLink>
          {user && <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <div className="relative">
              <button
                onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-ink-700 bg-ink-850 py-1 pl-1 pr-3 text-sm hover:border-ink-600"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-500 text-xs font-bold uppercase text-ink-950">
                  {user.username[0]}
                </span>
                <span className="font-medium text-slate-200">{user.username}</span>
              </button>
              {open && (
                <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-lg border border-ink-700 bg-ink-900 shadow-xl" onMouseLeave={() => setOpen(false)}>
                  <Link to="/dashboard" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-ink-800">Dashboard</Link>
                  <Link to="/problems" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-ink-800 sm:hidden">Problems</Link>
                  <Link to="/leaderboard" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-ink-800 sm:hidden">Leaderboard</Link>
                  <button
                    onClick={() => { logout(); setOpen(false); navigate("/"); }}
                    className="block w-full px-4 py-2.5 text-left text-sm text-rose-400 hover:bg-ink-800"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-ghost py-1.5">Log in</Link>
              <Link to="/register" className="btn-primary py-1.5">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
