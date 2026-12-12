import { useEffect, useState } from "react";
import api, { errorMessage } from "../api/client";
import { Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";

const MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" };

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/leaderboard")
      .then((r) => setRows(r.data.leaderboard))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const podium = rows.filter((r) => r.solved > 0).slice(0, 3);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-white">Leaderboard</h1>
      <p className="mt-1 text-slate-400">Ranked by problems solved, then score (Easy 10 · Medium 20 · Hard 30 pts).</p>

      {podium.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {podium.map((r) => (
            <div key={r.user_id} className={`card p-5 text-center ${r.rank === 1 ? "border-brand-500/50 bg-gradient-to-b from-brand-500/10 to-ink-900" : ""}`}>
              <div className="text-3xl">{MEDALS[r.rank]}</div>
              <div className="mt-2 text-lg font-bold text-white">{r.username}</div>
              <div className="mt-1 text-sm text-slate-400">{r.solved} solved · {r.score} pts</div>
            </div>
          ))}
        </div>
      )}

      <div className="card mt-8 overflow-hidden">
        {loading ? (
          <div className="grid h-48 place-items-center"><Spinner /></div>
        ) : error ? (
          <div className="p-8 text-center text-rose-400">{error}</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-700 bg-ink-850 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="w-20 px-5 py-3">Rank</th>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3 text-right">Solved</th>
                <th className="hidden px-5 py-3 text-right md:table-cell">Easy</th>
                <th className="hidden px-5 py-3 text-right md:table-cell">Medium</th>
                <th className="hidden px-5 py-3 text-right md:table-cell">Hard</th>
                <th className="px-5 py-3 text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const me = user && r.user_id === user.id;
                return (
                  <tr key={r.user_id} className={`border-b border-ink-800 last:border-0 ${me ? "bg-brand-500/10" : "hover:bg-ink-850"}`}>
                    <td className="px-5 py-3 font-semibold text-slate-300">{MEDALS[r.rank] && r.solved ? MEDALS[r.rank] : `#${r.rank}`}</td>
                    <td className="px-5 py-3">
                      <span className="font-medium text-white">{r.username}</span>
                      {me && <span className="ml-2 rounded bg-brand-500/20 px-1.5 py-0.5 text-xs font-semibold text-brand-400">you</span>}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-white">{r.solved}</td>
                    <td className="hidden px-5 py-3 text-right text-emerald-400 md:table-cell">{r.easy}</td>
                    <td className="hidden px-5 py-3 text-right text-amber-400 md:table-cell">{r.medium}</td>
                    <td className="hidden px-5 py-3 text-right text-rose-400 md:table-cell">{r.hard}</td>
                    <td className="px-5 py-3 text-right font-bold text-brand-400">{r.score}</td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={7} className="p-10 text-center text-slate-500">No users yet. Be the first!</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
