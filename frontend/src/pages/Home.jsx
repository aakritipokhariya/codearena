import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const features = [
  { icon: "⌨️", title: "In-browser editor", text: "A VS Code–style editor with syntax highlighting for C++, Python and Java." },
  { icon: "⚡", title: "Instant evaluation", text: "Your code runs against hidden test cases and you get a verdict in seconds." },
  { icon: "🏆", title: "Leaderboard", text: "Earn points for every problem you solve and climb the global rankings." },
  { icon: "📈", title: "Track progress", text: "A personal dashboard with your solved problems, streaks and submission history." },
];

export default function Home() {
  const { user } = useAuth();
  return (
    <main>
      <section className="relative overflow-hidden border-b border-ink-800">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.15),transparent_60%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:py-28">
          <div>
            <span className="mb-5 inline-block rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-400">
              Practice · Submit · Get ranked
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white md:text-6xl">
              Sharpen your coding skills in the <span className="text-brand-500">Arena</span>.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-slate-400">
              Solve Easy, Medium and Hard challenges, run your code against real test cases, and see where you stand on the leaderboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/problems" className="btn-primary px-6 py-3 text-base">Start solving →</Link>
              {!user && <Link to="/register" className="btn-ghost px-6 py-3 text-base">Create free account</Link>}
            </div>
          </div>

          <div className="card overflow-hidden shadow-2xl shadow-black/40">
            <div className="flex items-center gap-2 border-b border-ink-700 bg-ink-850 px-4 py-2.5">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-amber-500/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
              <span className="ml-3 font-mono text-xs text-slate-500">two_sum.py</span>
            </div>
            <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6">
<span className="text-violet-400">def</span> <span className="text-sky-300">two_sum</span>(nums, target):{"\n"}
{"    "}seen = {"{}"}{"\n"}
{"    "}<span className="text-violet-400">for</span> i, x <span className="text-violet-400">in</span> <span className="text-sky-300">enumerate</span>(nums):{"\n"}
{"        "}<span className="text-violet-400">if</span> target - x <span className="text-violet-400">in</span> seen:{"\n"}
{"            "}<span className="text-violet-400">return</span> seen[target - x], i{"\n"}
{"        "}seen[x] = i
            </pre>
            <div className="flex items-center justify-between border-t border-ink-700 bg-ink-850 px-5 py-3 text-sm">
              <span className="font-semibold text-emerald-400">✓ Accepted</span>
              <span className="text-slate-400">6 / 6 test cases passed · 37 ms</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card p-6">
              <div className="mb-3 text-2xl">{f.icon}</div>
              <h3 className="font-semibold text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-ink-800 py-8 text-center text-sm text-slate-500">
        CodeArena · Built with React, Tailwind CSS, Flask, MySQL and Judge0
      </footer>
    </main>
  );
}
