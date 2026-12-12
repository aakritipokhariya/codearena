import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import { CheckIcon, DIFF_BAR, DifficultyBadge, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";

const TABS = ["All", "Easy", "Medium", "Hard"];

export default function Problems() {
  const { user } = useAuth();
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("All");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .get("/problems")
      .then((r) => setProblems(r.data.problems))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = useMemo(
    () =>
      problems.filter(
        (p) =>
          (tab === "All" || p.difficulty === tab) &&
          (status === "all" || (status === "solved" ? p.status === "solved" : p.status !== "solved")) &&
          (p.title.toLowerCase().includes(query.toLowerCase()) || p.tags.some((t) => t.includes(query.toLowerCase())))
      ),
    [problems, tab, status, query]
  );

  const counts = useMemo(() => {
    const c = { Easy: [0, 0], Medium: [0, 0], Hard: [0, 0] };
    problems.forEach((p) => {
      c[p.difficulty][1]++;
      if (p.status === "solved") c[p.difficulty][0]++;
    });
    return c;
  }, [problems]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Problems</h1>
          <p className="mt-1 text-slate-400">Pick a challenge and start coding.</p>
        </div>
        {user && (
          <div className="flex gap-3">
            {Object.entries(counts).map(([d, [s, t]]) => (
              <div key={d} className="card min-w-[110px] px-4 py-3">
                <div className="text-xs font-semibold text-slate-400">{d}</div>
                <div className="mt-1 text-lg font-bold text-white">{s}<span className="text-sm font-medium text-slate-500"> / {t}</span></div>
                <div className="mt-2 h-1 overflow-hidden rounded bg-ink-700">
                  <div className={`h-full ${DIFF_BAR[d]}`} style={{ width: t ? `${(s / t) * 100}%` : 0 }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-ink-700 bg-ink-900 p-1">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${tab === t ? "bg-ink-700 text-white" : "text-slate-400 hover:text-white"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {user && (
          <select className="input w-auto py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="solved">Solved</option>
            <option value="todo">Not solved</option>
          </select>
        )}
        <input className="input ml-auto max-w-xs py-2" placeholder="Search title or tag…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="grid h-48 place-items-center"><Spinner /></div>
        ) : error ? (
          <div className="p-8 text-center text-rose-400">{error}</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-700 bg-ink-850 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="w-14 px-5 py-3">Status</th>
                <th className="px-5 py-3">Title</th>
                <th className="hidden px-5 py-3 md:table-cell">Tags</th>
                <th className="px-5 py-3">Difficulty</th>
                <th className="hidden px-5 py-3 text-right sm:table-cell">Acceptance</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <tr key={p.id} className={`border-b border-ink-800 last:border-0 hover:bg-ink-850 ${i % 2 ? "bg-ink-900" : "bg-ink-950/40"}`}>
                  <td className="px-5 py-3.5">
                    {p.status === "solved" ? (
                      <CheckIcon className="h-5 w-5 text-emerald-400" />
                    ) : p.status === "attempted" ? (
                      <span title="Attempted" className="block h-2.5 w-2.5 rounded-full bg-amber-400" />
                    ) : null}
                  </td>
                  <td className="px-5 py-3.5">
                    <Link to={`/problems/${p.slug}`} className="font-medium text-slate-100 hover:text-brand-400">
                      {p.id}. {p.title}
                    </Link>
                  </td>
                  <td className="hidden px-5 py-3.5 md:table-cell">
                    <div className="flex flex-wrap gap-1.5">
                      {p.tags.map((t) => (
                        <span key={t} className="rounded bg-ink-800 px-2 py-0.5 text-xs text-slate-400">{t}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3.5"><DifficultyBadge level={p.difficulty} /></td>
                  <td className="hidden px-5 py-3.5 text-right text-slate-400 sm:table-cell">
                    {p.acceptance == null ? "—" : `${p.acceptance}%`}
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr><td colSpan={5} className="p-10 text-center text-slate-500">No problems match your filters.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
