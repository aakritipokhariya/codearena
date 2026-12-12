import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import { DIFF_BAR, DIFF_TEXT, DifficultyBadge, LANG_LABEL, Spinner, StatusText, timeAgo } from "../components/ui";

function Stat({ label, value, sub }) {
  return (
    <div className="card p-5">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-2 text-3xl font-extrabold text-white">{value}</div>
      {sub && <div className="mt-1 text-sm text-slate-500">{sub}</div>}
    </div>
  );
}

function Ring({ solved, total }) {
  const pct = total ? solved / total : 0;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 128 128" className="h-36 w-36">
      <circle cx="64" cy="64" r={r} fill="none" stroke="#273044" strokeWidth="10" />
      <circle
        cx="64" cy="64" r={r} fill="none" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 64 64)"
      />
      <text x="64" y="62" textAnchor="middle" className="fill-white text-[26px] font-extrabold">{solved}</text>
      <text x="64" y="82" textAnchor="middle" className="fill-slate-500 text-[12px]">of {total} solved</text>
    </svg>
  );
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/dashboard").then((r) => setD(r.data)).catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <p className="p-10 text-center text-rose-400">{error}</p>;
  if (!d) return <div className="grid h-64 place-items-center"><Spinner /></div>;

  const maxDay = Math.max(1, ...d.activity.map((a) => a.count));
  const langTotal = Object.values(d.languages).reduce((a, b) => a + b, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-2xl font-extrabold uppercase text-ink-950">{d.user.username[0]}</span>
        <div>
          <h1 className="text-3xl font-extrabold text-white">{d.user.username}</h1>
          <p className="text-slate-400">Member since {new Date(d.user.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
        </div>
        <Link to="/problems" className="btn-primary ml-auto">Solve a problem →</Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Global rank" value={d.rank ? `#${d.rank}` : "—"} sub={`out of ${d.total_users} users`} />
        <Stat label="Score" value={d.score} sub="Easy 10 · Med 20 · Hard 30" />
        <Stat label="Acceptance" value={`${d.acceptance_rate}%`} sub={`${d.accepted} of ${d.submissions} submissions`} />
        <Stat label="Streak" value={`${d.streak} 🔥`} sub={d.streak === 1 ? "day" : "days in a row"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card flex items-center gap-6 p-6 lg:col-span-1">
          <Ring solved={d.solved.total} total={d.totals.total} />
          <div className="flex-1 space-y-4">
            {["Easy", "Medium", "Hard"].map((lvl) => (
              <div key={lvl}>
                <div className="flex justify-between text-sm">
                  <span className={`font-semibold ${DIFF_TEXT[lvl]}`}>{lvl}</span>
                  <span className="text-slate-400">{d.solved[lvl]}/{d.totals[lvl]}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-700">
                  <div className={`h-full rounded-full ${DIFF_BAR[lvl]}`} style={{ width: `${d.totals[lvl] ? (d.solved[lvl] / d.totals[lvl]) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bold text-white">Activity</h2>
            <span className="text-xs text-slate-500">submissions · last 30 days</span>
          </div>
          <div className="mt-5 flex h-36 items-end gap-1">
            {d.activity.map((a) => (
              <div key={a.date} className="group relative flex h-full flex-1 items-end">
                <div
                  className={`w-full rounded-t ${a.count ? "bg-brand-500" : "bg-ink-700"}`}
                  style={{ height: a.count ? `${Math.max(8, (a.count / maxDay) * 100)}%` : "4px" }}
                />
                <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink-700 px-2 py-1 text-xs text-white group-hover:block">
                  {a.count} · {new Date(a.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-300">Languages</h3>
              {langTotal === 0 ? <p className="text-sm text-slate-500">No submissions yet.</p> : (
                <div className="space-y-2">
                  {Object.entries(d.languages).sort((a, b) => b[1] - a[1]).map(([lang, n]) => (
                    <div key={lang} className="flex items-center gap-3 text-sm">
                      <span className="w-14 text-slate-300">{LANG_LABEL[lang]}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-700">
                        <div className="h-full rounded-full bg-sky-400" style={{ width: `${(n / langTotal) * 100}%` }} />
                      </div>
                      <span className="w-6 text-right text-slate-400">{n}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-300">Verdicts</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(d.verdicts).map(([v, n]) => (
                  <span key={v} className="rounded-lg border border-ink-700 bg-ink-850 px-3 py-1.5 text-xs">
                    <StatusText status={v} /> <span className="text-slate-400">× {n}</span>
                  </span>
                ))}
                {!Object.keys(d.verdicts).length && <p className="text-sm text-slate-500">—</p>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        <h2 className="border-b border-ink-700 px-6 py-4 font-bold text-white">Recent submissions</h2>
        {d.recent.length === 0 ? (
          <p className="p-6 text-slate-500">Nothing here yet — <Link to="/problems" className="text-brand-400 hover:underline">solve your first problem</Link>.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <tbody>
              {d.recent.map((s) => (
                <tr key={s.id} className="border-b border-ink-800 last:border-0 hover:bg-ink-850">
                  <td className="px-6 py-3"><Link to={`/problems/${s.problem_slug}`} className="font-medium text-slate-100 hover:text-brand-400">{s.problem_title}</Link></td>
                  <td className="hidden px-6 py-3 sm:table-cell"><DifficultyBadge level={s.difficulty} /></td>
                  <td className="px-6 py-3"><StatusText status={s.status} /></td>
                  <td className="hidden px-6 py-3 text-slate-400 md:table-cell">{LANG_LABEL[s.language]}</td>
                  <td className="px-6 py-3 text-right text-slate-500">{timeAgo(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
