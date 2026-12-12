import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { AuthShell } from "./Login";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      await register(form.username.trim(), form.email.trim(), form.password);
      navigate("/problems", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Join CodeArena"
      subtitle="Create your account and start climbing the leaderboard"
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand-400 hover:underline">Log in</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</div>}
        <div>
          <label className="label">Username</label>
          <input className="input" autoFocus required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" title="Letters, numbers and underscore only" value={form.username} onChange={set("username")} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" required value={form.email} onChange={set("email")} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" required minLength={6} value={form.password} onChange={set("password")} />
          </div>
          <div>
            <label className="label">Confirm</label>
            <input className="input" type="password" required minLength={6} value={form.confirm} onChange={set("confirm")} />
          </div>
        </div>
        <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
    </AuthShell>
  );
}
