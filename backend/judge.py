"""Code execution + evaluation.

Two modes (set JUDGE_MODE in .env):
  judge0 - sends code to the Judge0 API (RapidAPI hosted or self-hosted). Use this in production.
  local  - compiles/runs code on this machine with g++ / javac / python. For local demos only:
           it is NOT sandboxed, never expose it publicly.

Both modes return results in the same shape:
  {"status": "OK" | "CE" | "RE" | "TLE" | "IE", "stdout": str, "stderr": str, "time_ms": int|None}
"""

import base64
import os
import shutil
import subprocess
import sys
import tempfile
import time

import requests
from flask import current_app

LANGUAGES = {
    # Judge0 CE language ids: 54 = C++ (GCC 9.2.0), 71 = Python 3.8.1, 62 = Java (OpenJDK 13)
    "cpp": {"name": "C++", "judge0_id": 54},
    "python": {"name": "Python", "judge0_id": 71},
    "java": {"name": "Java", "judge0_id": 62},
}

TIME_LIMIT_SEC = 2.0

VERDICTS = {
    "CE": "Compilation Error",
    "RE": "Runtime Error",
    "TLE": "Time Limit Exceeded",
    "IE": "Internal Error",
}


class JudgeError(Exception):
    pass


# ---------------------------------------------------------------- helpers
def _b64(s):
    return base64.b64encode((s or "").encode()).decode()


def _unb64(s):
    if not s:
        return ""
    try:
        return base64.b64decode(s).decode(errors="replace")
    except Exception:
        return s


def normalize(text):
    """Ignore trailing spaces on each line and trailing blank lines."""
    lines = [ln.rstrip() for ln in (text or "").replace("\r\n", "\n").split("\n")]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


# ---------------------------------------------------------------- Judge0
def _judge0_headers():
    cfg = current_app.config
    headers = {"Content-Type": "application/json"}
    key = cfg["JUDGE0_API_KEY"]
    if key:
        if "rapidapi" in cfg["JUDGE0_URL"]:
            headers["X-RapidAPI-Key"] = key
            headers["X-RapidAPI-Host"] = cfg["JUDGE0_HOST"]
        else:
            headers["X-Auth-Token"] = key
    return headers


def _judge0_batch(code, language, inputs):
    cfg = current_app.config
    if "rapidapi" in cfg["JUDGE0_URL"] and not cfg["JUDGE0_API_KEY"]:
        raise JudgeError(
            "JUDGE0_API_KEY is not set. Add it to backend/.env, or set JUDGE_MODE=local for local testing."
        )
    base = cfg["JUDGE0_URL"]
    headers = _judge0_headers()
    lang_id = LANGUAGES[language]["judge0_id"]

    submissions = [
        {
            "language_id": lang_id,
            "source_code": _b64(code),
            "stdin": _b64(stdin),
            "cpu_time_limit": TIME_LIMIT_SEC,
        }
        for stdin in inputs
    ]
    try:
        r = requests.post(
            f"{base}/submissions/batch?base64_encoded=true",
            json={"submissions": submissions},
            headers=headers,
            timeout=30,
        )
    except requests.RequestException as e:
        raise JudgeError(f"Could not reach Judge0: {e}")
    if r.status_code >= 400:
        raise JudgeError(f"Judge0 error {r.status_code}: {r.text[:300]}")
    tokens = [item.get("token") for item in r.json()]
    if not all(tokens):
        raise JudgeError(f"Judge0 rejected the submission: {r.text[:300]}")

    fields = "token,stdout,stderr,compile_output,message,status,time"
    deadline = time.time() + 60
    while True:
        time.sleep(1)
        g = requests.get(
            f"{base}/submissions/batch",
            params={"tokens": ",".join(tokens), "base64_encoded": "true", "fields": fields},
            headers=headers,
            timeout=30,
        )
        if g.status_code >= 400:
            raise JudgeError(f"Judge0 error {g.status_code}: {g.text[:300]}")
        subs = g.json().get("submissions", [])
        if all(s and s["status"]["id"] > 2 for s in subs):  # 1=In Queue, 2=Processing
            break
        if time.time() > deadline:
            raise JudgeError("Judge0 took too long to respond.")

    results = []
    for s in subs:
        sid = s["status"]["id"]
        if sid in (3, 4):
            status = "OK"
        elif sid == 5:
            status = "TLE"
        elif sid == 6:
            status = "CE"
        elif 7 <= sid <= 12:
            status = "RE"
        else:
            status = "IE"
        stderr = _unb64(s.get("compile_output")) if status == "CE" else _unb64(s.get("stderr"))
        if not stderr and status in ("RE", "IE"):
            stderr = s["status"].get("description", "") + ("\n" + _unb64(s.get("message")) if s.get("message") else "")
        results.append(
            {
                "status": status,
                "stdout": _unb64(s.get("stdout")),
                "stderr": stderr,
                "time_ms": int(float(s["time"]) * 1000) if s.get("time") else None,
            }
        )
    return results


# ---------------------------------------------------------------- local runner
def _local_batch(code, language, inputs):
    workdir = tempfile.mkdtemp(prefix="codearena_")
    clean = lambda text: (text or "").replace(workdir + os.sep, "")  # hide server paths
    try:
        if language == "python":
            path = os.path.join(workdir, "main.py")
            with open(path, "w") as f:
                f.write(code)
            cmd = [sys.executable, path]
            limit = TIME_LIMIT_SEC * 2
        elif language == "cpp":
            if not shutil.which("g++"):
                raise JudgeError("g++ is not installed on the server.")
            src, exe = os.path.join(workdir, "main.cpp"), os.path.join(workdir, "main")
            with open(src, "w") as f:
                f.write(code)
            c = subprocess.run(["g++", "-O2", "-std=c++17", src, "-o", exe], capture_output=True, text=True, timeout=30)
            if c.returncode != 0:
                return [{"status": "CE", "stdout": "", "stderr": clean(c.stderr), "time_ms": None} for _ in inputs]
            cmd = [exe]
            limit = TIME_LIMIT_SEC
        elif language == "java":
            if not shutil.which("javac"):
                raise JudgeError("javac is not installed on the server.")
            src = os.path.join(workdir, "Main.java")
            with open(src, "w") as f:
                f.write(code)
            c = subprocess.run(["javac", src], capture_output=True, text=True, timeout=60, cwd=workdir)
            if c.returncode != 0:
                return [{"status": "CE", "stdout": "", "stderr": clean(c.stderr), "time_ms": None} for _ in inputs]
            cmd = ["java", "-Xss64m", "-cp", workdir, "Main"]
            limit = TIME_LIMIT_SEC * 2
        else:
            raise JudgeError("Unsupported language")

        results = []
        for stdin in inputs:
            start = time.time()
            try:
                p = subprocess.run(cmd, input=stdin, capture_output=True, text=True, timeout=limit, cwd=workdir)
                ms = int((time.time() - start) * 1000)
                status = "OK" if p.returncode == 0 else "RE"
                results.append({"status": status, "stdout": p.stdout, "stderr": clean(p.stderr[-4000:]), "time_ms": ms})
            except subprocess.TimeoutExpired:
                results.append({"status": "TLE", "stdout": "", "stderr": "", "time_ms": int(limit * 1000)})
        return results
    finally:
        shutil.rmtree(workdir, ignore_errors=True)


# ---------------------------------------------------------------- public API
def run_batch(code, language, inputs):
    if language not in LANGUAGES:
        raise JudgeError("Unsupported language. Use cpp, python or java.")
    if current_app.config["JUDGE_MODE"] == "local":
        return _local_batch(code, language, inputs)
    return _judge0_batch(code, language, inputs)


def run_custom(code, language, stdin):
    return run_batch(code, language, [stdin])[0]


def evaluate(code, language, test_cases):
    """Run code against all test cases. Returns verdict + per-test details."""
    results = run_batch(code, language, [tc.input for tc in test_cases])
    details, passed, verdict, max_time = [], 0, None, 0

    for tc, res in zip(test_cases, results):
        if res["status"] == "OK":
            ok = normalize(res["stdout"]) == normalize(tc.expected_output)
            case_status = "Accepted" if ok else "Wrong Answer"
        else:
            ok = False
            case_status = VERDICTS[res["status"]]
        if ok:
            passed += 1
        elif verdict is None:
            verdict = case_status
        if res.get("time_ms"):
            max_time = max(max_time, res["time_ms"])

        item = {"status": case_status, "passed": ok, "sample": tc.is_sample, "time_ms": res.get("time_ms")}
        if tc.is_sample:  # only reveal data for sample tests
            item.update({"input": tc.input, "expected": tc.expected_output, "output": res["stdout"][:5000]})
        details.append(item)

    error = ""
    first_bad = next((r for r in results if r["status"] in ("CE", "RE")), None)
    if first_bad:
        error = first_bad["stderr"][:5000]

    return {
        "status": verdict or "Accepted",
        "passed": passed,
        "total": len(test_cases),
        "runtime_ms": max_time or None,
        "error": error,
        "results": details,
    }
