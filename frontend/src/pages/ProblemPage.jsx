import Editor from "@monaco-editor/react";
import "../monacoSetup";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage, storage } from "../api/client";
import { CheckIcon, DifficultyBadge, LANG_LABEL, Spinner, StatusText, timeAgo } from "../components/ui";
import { useAuth } from "../context/AuthContext";

const TEMPLATES = {
  python: `import sys

def main():
    data = sys.stdin.read().split()
    # write your code here


if __name__ == "__main__":
    main()
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // write your code here

    return 0;
}
`,
  java: `import java.util.*;
import java.io.*;

// Keep the class name "Main"
public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));

        // write your code here
    }
}
`,
};

const MONACO_LANG = { python: "python", cpp: "cpp", java: "java" };

function Section({ title, children }) {
  if (!children) return null;
  return (
    <div className="mt-6">
      <h3 className="mb-2 text-sm font-bold text-white">{title}</h3>
      <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{children}</div>
    </div>
  );
}

function CodeBox({ label, value }) {
  return (
    <div>
      <div className="mb-1 text-xs font-semibold text-slate-400">{label}</div>
      <pre className="max-h-48 overflow-auto rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-xs text-slate-200">{value || " "}</pre>
    </div>
  );
}

export default function ProblemPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [problem, setProblem] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [leftTab, setLeftTab] = useState("description");
  const [language, setLanguage] = useState(() => storage.get("ca_lang") || "python");
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [consoleTab, setConsoleTab] = useState("input");
  const [busy, setBusy] = useState(null); // "run" | "submit" | null
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [actionError, setActionError] = useState("");
  const [subs, setSubs] = useState([]);
  const [viewSub, setViewSub] = useState(null);
  const loadedKey = useRef("");

  const draftKey = (lang) => `ca_code_${slug}_${lang}`;

  // load problem
  useEffect(() => {
    setProblem(null);
    setLoadError("");
    setRunResult(null);
    setSubmitResult(null);
    api
      .get(`/problems/${slug}`)
      .then((r) => {
        setProblem(r.data.problem);
        setCustomInput(r.data.problem.samples?.[0]?.input || "");
      })
      .catch((e) => setLoadError(errorMessage(e)));
  }, [slug, user]);

  // load draft for language
  useEffect(() => {
    const key = draftKey(language);
    loadedKey.current = key;
    setCode(storage.get(key) ?? TEMPLATES[language]);
    storage.set("ca_lang", language);
  }, [slug, language]);

  const onCodeChange = (val) => {
    setCode(val ?? "");
    if (loadedKey.current === draftKey(language)) storage.set(draftKey(language), val ?? "");
  };

  const loadSubs = useCallback(() => {
    if (!user || !problem) return;
    api.get(`/submissions?problem_id=${problem.id}`).then((r) => setSubs(r.data.submissions)).catch(() => {});
  }, [user, problem]);

  useEffect(() => { loadSubs(); }, [loadSubs]);

  const run = async () => {
    setBusy("run");
    setActionError("");
    setConsoleTab("result");
    setSubmitResult(null);
    setRunResult(null);
    try {
      const { data } = await api.post("/run", { language, code, input: customInput });
      setRunResult(data);
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const submit = async () => {
    setBusy("submit");
    setActionError("");
    setConsoleTab("result");
    setRunResult(null);
    setSubmitResult(null);
    try {
      const { data } = await api.post("/submit", { problem_id: problem.id, language, code });
      setSubmitResult(data);
      if (data.status === "Accepted") setProblem((p) => ({ ...p, solved: true }));
      loadSubs();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const resetCode = () => {
    if (!window.confirm || window.confirm("Reset code to the starter template?")) {
      setCode(TEMPLATES[language]);
      storage.set(draftKey(language), TEMPLATES[language]);
    }
  };

  const openSub = async (id) => {
    try {
      const { data } = await api.get(`/submissions/${id}`);
      setViewSub(data.submission);
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  // Ctrl/Cmd + Enter = run, Ctrl/Cmd + Shift + Enter = submit
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && user && problem && !busy) {
        e.preventDefault();
        e.shiftKey ? submit() : run();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  if (loadError)
    return (
      <div className="grid flex-1 place-items-center text-center">
        <div>
          <p className="text-rose-400">{loadError}</p>
          <Link to="/problems" className="btn-ghost mt-4">← Back to problems</Link>
        </div>
      </div>
    );
  if (!problem) return <div className="grid flex-1 place-items-center"><Spinner className="h-8 w-8" /></div>;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-2 lg:flex-row">
      {/* ---------- left: description / submissions ---------- */}
      <section className="card flex min-h-[50vh] flex-col overflow-hidden lg:min-h-0 lg:w-[44%]">
        <div className="flex border-b border-ink-700 bg-ink-850 px-2">
          {[["description", "Description"], ["submissions", "Submissions"]].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setLeftTab(k)}
              className={`border-b-2 px-4 py-2.5 text-sm font-medium ${leftTab === k ? "border-brand-500 text-white" : "border-transparent text-slate-400 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {leftTab === "description" ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <h1 className="text-2xl font-bold text-white">{problem.id}. {problem.title}</h1>
                {problem.solved && (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                    <CheckIcon className="h-4 w-4" /> Solved
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <DifficultyBadge level={problem.difficulty} />
                <span className="text-xs text-slate-500">{problem.points} pts</span>
                {problem.tags.map((t) => (
                  <span key={t} className="rounded bg-ink-800 px-2 py-0.5 text-xs text-slate-400">{t}</span>
                ))}
              </div>

              <div className="mt-6 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-300">{problem.description}</div>
              <Section title="Input Format">{problem.input_format}</Section>
              <Section title="Output Format">{problem.output_format}</Section>

              {problem.samples.map((s, i) => (
                <div key={i} className="mt-6">
                  <h3 className="mb-2 text-sm font-bold text-white">Example {i + 1}</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <CodeBox label="Input" value={s.input} />
                    <CodeBox label="Output" value={s.output} />
                  </div>
                </div>
              ))}

              <Section title="Constraints">
                {problem.constraints && <code className="font-mono text-xs text-slate-300">{problem.constraints}</code>}
              </Section>
            </>
          ) : !user ? (
            <p className="text-slate-400"><Link to="/login" className="text-brand-400 hover:underline">Log in</Link> to see your submissions.</p>
          ) : subs.length === 0 ? (
            <p className="text-slate-500">No submissions yet. Write some code and hit Submit!</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-slate-500">
                <tr><th className="pb-3">Status</th><th className="pb-3">Language</th><th className="pb-3">Tests</th><th className="pb-3">Time</th><th className="pb-3 text-right">When</th></tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id} onClick={() => openSub(s.id)} className="cursor-pointer border-t border-ink-800 hover:bg-ink-850">
                    <td className="py-3"><StatusText status={s.status} /></td>
                    <td className="py-3 text-slate-300">{LANG_LABEL[s.language]}</td>
                    <td className="py-3 text-slate-400">{s.passed}/{s.total}</td>
                    <td className="py-3 text-slate-400">{s.runtime_ms != null ? `${s.runtime_ms} ms` : "—"}</td>
                    <td className="py-3 text-right text-slate-500">{timeAgo(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* ---------- right: editor + console ---------- */}
      <section className="flex min-h-[80vh] flex-1 flex-col gap-2 lg:min-h-0">
        <div className="card flex min-h-[320px] flex-1 flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-ink-700 bg-ink-850 px-3 py-2">
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-md border border-ink-700 bg-ink-900 px-2 py-1.5 text-sm text-slate-200 outline-none focus:border-brand-500">
              <option value="python">Python</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
            </select>
            <button onClick={resetCode} className="rounded-md px-2 py-1.5 text-xs text-slate-400 hover:bg-ink-800 hover:text-white" title="Reset to template">↺ Reset</button>
            <span className="ml-auto hidden text-xs text-slate-500 md:inline">Ctrl+Enter run · Ctrl+Shift+Enter submit</span>
          </div>
          <div className="min-h-0 flex-1">
            <Editor
              theme="vs-dark"
              language={MONACO_LANG[language]}
              value={code}
              onChange={onCodeChange}
              loading={<Spinner />}
              options={{
                fontSize: 14,
                fontFamily: "JetBrains Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                padding: { top: 12 },
              }}
            />
          </div>
        </div>

        <div className="card flex h-[38%] min-h-[220px] flex-col overflow-hidden">
          <div className="flex items-center border-b border-ink-700 bg-ink-850 px-2">
            {[["input", "Custom Input"], ["result", "Result"]].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setConsoleTab(k)}
                className={`border-b-2 px-4 py-2.5 text-sm font-medium ${consoleTab === k ? "border-brand-500 text-white" : "border-transparent text-slate-400 hover:text-white"}`}
              >
                {label}
              </button>
            ))}
            <div className="ml-auto flex gap-2 py-1.5 pr-1">
              {user ? (
                <>
                  <button onClick={run} disabled={!!busy} className="btn-ghost py-1.5">
                    {busy === "run" ? <Spinner className="h-4 w-4" /> : "▶"} Run
                  </button>
                  <button onClick={submit} disabled={!!busy} className="btn-green py-1.5">
                    {busy === "submit" ? <Spinner className="h-4 w-4 text-white" /> : null} Submit
                  </button>
                </>
              ) : (
                <Link to="/login" state={{ from: `/problems/${slug}` }} className="btn-primary py-1.5">Log in to run code</Link>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {consoleTab === "input" ? (
              <textarea
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                spellCheck={false}
                className="h-full min-h-[120px] w-full resize-none rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-sm text-slate-200 outline-none focus:border-brand-500"
                placeholder="Input passed to your program's stdin when you click Run"
              />
            ) : busy ? (
              <div className="flex items-center gap-3 text-slate-400">
                <Spinner className="h-5 w-5" /> {busy === "submit" ? "Judging your solution against all test cases…" : "Running your code…"}
              </div>
            ) : actionError ? (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{actionError}</div>
            ) : submitResult ? (
              <SubmitResult r={submitResult} />
            ) : runResult ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <StatusText status={runResult.status === "Finished" ? "Accepted" : runResult.status} className="text-lg" />
                  {runResult.status === "Finished" && <span className="text-sm text-slate-500">(ran successfully — use Submit to check correctness)</span>}
                  {runResult.time_ms != null && <span className="ml-auto text-sm text-slate-400">{runResult.time_ms} ms</span>}
                </div>
                <CodeBox label="Your output (stdout)" value={runResult.stdout} />
                {runResult.stderr && <CodeBox label="Errors (stderr)" value={runResult.stderr} />}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Run your code with custom input, or submit to test it against all test cases.</p>
            )}
          </div>
        </div>
      </section>

      {/* ---------- submission code modal ---------- */}
      {viewSub && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setViewSub(null)}>
          <div className="card flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-ink-700 bg-ink-850 px-5 py-3">
              <StatusText status={viewSub.status} />
              <span className="text-sm text-slate-400">{LANG_LABEL[viewSub.language]} · {viewSub.passed}/{viewSub.total} tests · {new Date(viewSub.created_at).toLocaleString()}</span>
              <button onClick={() => setViewSub(null)} className="ml-auto text-slate-400 hover:text-white">✕</button>
            </div>
            <pre className="flex-1 overflow-auto bg-ink-950 p-5 font-mono text-sm text-slate-200">{viewSub.code}</pre>
            <div className="flex justify-end gap-2 border-t border-ink-700 bg-ink-850 px-5 py-3">
              <button
                className="btn-primary"
                onClick={() => {
                  storage.set(draftKey(viewSub.language), viewSub.code);
                  if (viewSub.language === language) setCode(viewSub.code);
                  else setLanguage(viewSub.language);
                  setViewSub(null);
                }}
              >
                Load into editor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SubmitResult({ r }) {
  const accepted = r.status === "Accepted";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <StatusText status={r.status} className="text-xl" />
        <span className="text-sm text-slate-400">{r.passed} / {r.total} test cases passed</span>
        {r.runtime_ms != null && <span className="text-sm text-slate-400">· {r.runtime_ms} ms</span>}
        {accepted && r.first_solve && (
          <span className="ml-auto rounded-full bg-brand-500/15 px-3 py-1 text-xs font-semibold text-brand-400">🎉 New problem solved!</span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {r.results.map((t, i) => (
          <span
            key={i}
            title={`${t.sample ? "Sample" : "Hidden"} test ${i + 1}: ${t.status}`}
            className={`grid h-7 min-w-[28px] place-items-center rounded px-1.5 text-xs font-semibold ${t.passed ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}
          >
            {i + 1}
          </span>
        ))}
      </div>

      {r.error && <CodeBox label="Error" value={r.error} />}

      {r.results
        .filter((t) => t.sample && !t.passed && t.status === "Wrong Answer")
        .slice(0, 1)
        .map((t, i) => (
          <div key={i} className="grid gap-3 md:grid-cols-3">
            <CodeBox label="Input" value={t.input} />
            <CodeBox label="Expected" value={t.expected} />
            <CodeBox label="Your output" value={t.output} />
          </div>
        ))}

      {!accepted && !r.error && r.results.every((t) => !t.sample || t.passed) && (
        <p className="text-sm text-slate-500">Your code passes the examples but fails a hidden test. Think about edge cases and large inputs.</p>
      )}
    </div>
  );
}
