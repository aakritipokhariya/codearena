export const DIFF_STYLES = {
  Easy: "text-emerald-400 bg-emerald-400/10 ring-emerald-400/20",
  Medium: "text-amber-400 bg-amber-400/10 ring-amber-400/20",
  Hard: "text-rose-400 bg-rose-400/10 ring-rose-400/20",
};

export const DIFF_TEXT = { Easy: "text-emerald-400", Medium: "text-amber-400", Hard: "text-rose-400" };
export const DIFF_BAR = { Easy: "bg-emerald-400", Medium: "bg-amber-400", Hard: "bg-rose-400" };

export const LANG_LABEL = { cpp: "C++", python: "Python", java: "Java" };

export function DifficultyBadge({ level }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${DIFF_STYLES[level] || ""}`}>
      {level}
    </span>
  );
}

export function StatusText({ status, className = "" }) {
  const color =
    status === "Accepted" ? "text-emerald-400" : status === "Wrong Answer" ? "text-rose-400" : "text-amber-400";
  return <span className={`font-semibold ${color} ${className}`}>{status}</span>;
}

export function Spinner({ className = "h-6 w-6" }) {
  return (
    <svg className={`animate-spin text-brand-500 ${className}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function CheckIcon({ className = "h-5 w-5" }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd" />
    </svg>
  );
}

export function timeAgo(iso) {
  if (!iso) return "";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500 font-mono text-sm font-bold text-ink-950">{"</>"}</span>
      <span className="text-lg font-extrabold tracking-tight text-white">
        Code<span className="text-brand-500">Arena</span>
      </span>
    </span>
  );
}
