import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="grid min-h-[calc(100vh-3.5rem)] place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <h1 className="text-center text-3xl font-extrabold text-white">{title}</h1>
        <p className="mt-2 text-center text-slate-400">{subtitle}</p>
        <div className="card mt-8 p-7">{children}</div>
        <p className="mt-6 text-center text-sm text-slate-400">{footer}</p>
      </div>
    </main>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form.username.trim(), form.password);
      navigate(location.state?.from || "/problems", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue solving"
      footer={<>New to CodeArena? <Link to="/register" className="font-semibold text-brand-400 hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</div>}
        <div>
          <label className="label">Username or email</label>
          <input className="input" autoFocus required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
    </AuthShell>
  );
}
