# CodeArena – Online Coding & Evaluation Platform

CodeArena is a website where users can practice coding questions, submit solutions in **C++, Python or Java**, and get an instant verdict (Accepted / Wrong Answer / Compilation Error / Runtime Error / Time Limit Exceeded) from automated test cases.

**Tech stack:** React.js (Vite) · Tailwind CSS · Python Flask · MySQL · Judge0 API · JWT auth · Monaco Editor

## Features

- **User login.** Register and log in with JWT authentication; passwords are hashed.
- **12 coding questions**: 5 Easy, 4 Medium, 3 Hard, each with sample and hidden test cases (including large inputs, so slow solutions get *Time Limit Exceeded*).
- **Code editor.** The Monaco editor (the one VS Code uses) with syntax highlighting. Your code is auto-saved per problem and per language.
- **Run and Submit.** *Run* executes your code on custom input. *Submit* judges it against every test case.
- **Detailed results.** You get a pass/fail badge per test, plus compiler errors, and Input / Expected / Your output for failed examples.
- **Submission history.** You can view past code and load it back into the editor.
- **Leaderboard.** Users are ranked by problems solved, then score (Easy 10, Medium 20, Hard 30 points).
- **User dashboard.** Rank, score, acceptance rate, daily streak, a solved-by-difficulty ring, a 30-day activity chart, a language breakdown and recent submissions.
- **Problem list.** Filter by difficulty and solved/unsolved status, search by title or tag, and see the acceptance rate for each problem.

## Project structure

```
codearena/
├── backend/                  Flask REST API
│   ├── app.py                App factory and entry point
│   ├── config.py             Settings (read from .env)
│   ├── models.py             SQLAlchemy models: User, Problem, TestCase, Submission
│   ├── judge.py              Judge0 integration, local runner and answer checking
│   ├── seed.py               Loads the 12 problems and test cases
│   ├── routes/
│   │   ├── auth.py           /api/auth/register, /login, /me
│   │   ├── problems.py       /api/problems, /api/problems/<slug>
│   │   ├── submissions.py    /api/run, /api/submit, /api/submissions
│   │   └── stats.py          /api/leaderboard, /api/dashboard
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 React + Tailwind (Vite)
│   └── src/
│       ├── pages/            Home, Login, Register, Problems, ProblemPage, Leaderboard, Dashboard
│       ├── components/       Navbar, shared UI
│       ├── context/          AuthContext (login state)
│       └── api/client.js     Axios with JWT header
└── docker-compose.yml        MySQL in one command (optional)
```

## Quick start on Windows (one click)

Double-click **`start-codearena.bat`**. It creates a local demo setup (SQLite database and local code runner), installs everything, starts both servers, opens VS Code and opens http://localhost:5173. It needs Python and Node.js installed. For the full MySQL + Judge0 setup, follow the steps below.

## Setup (about 10 minutes)

### Requirements
- Python 3.10+
- Node.js 18+
- MySQL 8. Install it locally, or run `docker compose up -d` in this folder.

### 1. Database

Create the database in MySQL:

```sql
CREATE DATABASE codearena CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

If you use Docker, `docker compose up -d` creates it for you (user `root`, password `password`).

### 2. Judge0 API key (free)

1. Sign up at https://rapidapi.com and open **Judge0 CE**: https://rapidapi.com/judge0-official/api/judge0-ce
2. Subscribe to the **Basic (free)** plan.
3. Copy your `X-RapidAPI-Key`.

> **No key yet, or you're demoing offline?** Set `JUDGE_MODE=local` in `.env`. Code then runs with the `python`, `g++` and `javac` installed on your machine. Use this only on your own computer, because it is not sandboxed.

### 3. Backend

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate      Mac/Linux: source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set DATABASE_URL (your MySQL password) and JUDGE0_API_KEY

python seed.py              # creates the tables and loads the 12 problems
python app.py               # API runs at http://localhost:5000
```

Check that it works: open http://localhost:5000/api/health

### 4. Frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev                 # opens at http://localhost:5173
```

Vite forwards `/api` calls to Flask on port 5000, so no extra configuration is needed in development.

### 5. Try it
Register an account, open **Two Sum**, write a solution, click **Run**, and then **Submit**.

## API reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | `{username, email, password}` returns `{token, user}` |
| POST | `/api/auth/login` | – | `{username (or email), password}` returns `{token, user}` |
| GET | `/api/auth/me` | ✔ | Current user |
| GET | `/api/problems` | optional | All problems (+ solved status when logged in) |
| GET | `/api/problems/<slug>` | optional | Problem details and sample tests |
| POST | `/api/run` | ✔ | `{language, code, input}`: runs on custom input |
| POST | `/api/submit` | ✔ | `{problem_id, language, code}`: judges and saves the submission |
| GET | `/api/submissions?problem_id=` | ✔ | Your submissions |
| GET | `/api/submissions/<id>` | ✔ | One submission, including its code |
| GET | `/api/leaderboard` | – | Top 100 users |
| GET | `/api/dashboard` | ✔ | Your stats |

`language` must be one of `cpp`, `python` or `java`. Java code must use `public class Main`.

## How evaluation works

1. The user submits code. Flask loads every test case for the problem.
2. All test cases are sent to Judge0 in **one batch request** (`/submissions/batch`), and Flask polls until they finish.
3. Each output is compared with the expected output. Trailing spaces and blank lines are ignored.
4. The verdict is the first failing status (Compilation Error, Runtime Error, Time Limit Exceeded or Wrong Answer), or **Accepted** if every test passes. The time limit is 2 seconds per test.
5. The submission is saved to MySQL, and the dashboard and leaderboard update automatically.

Only sample test data is sent back to the browser. Hidden test inputs stay on the server.

## Adding your own problems

Open `backend/seed.py` and add an entry to `PROBLEMS`. Give it a title, slug, difficulty, description, a reference `solve` function, sample inputs and hidden inputs. Then run `python seed.py`. Expected outputs are computed from your reference solution, so they are always correct.

## Deployment (free options)

| Part | Where | Notes |
|---|---|---|
| MySQL | Railway, Aiven or Clever Cloud | Copy the connection string into `DATABASE_URL` as `mysql+pymysql://...` |
| Backend | Render or Railway | Root: `backend`, build: `pip install -r requirements.txt`, start: `gunicorn app:app --timeout 120`. Add the `.env` values as environment variables, then run `python seed.py` once from the shell |
| Frontend | Vercel or Netlify | Root: `frontend`, build: `npm run build`, output: `dist`. Set `VITE_API_URL=https://YOUR-BACKEND/api`. Add an SPA rewrite so every route serves `/index.html` |

On the backend, set `CORS_ORIGINS` to your frontend URL and `JWT_SECRET_KEY` to a long random string. Always use `JUDGE_MODE=judge0` in production.

## Resume description

**CodeArena – Online Coding & Evaluation Platform** | React.js, Tailwind CSS, Python Flask, MySQL, Judge0 API, REST APIs

- Developed a full-stack coding platform where users solve Easy, Medium and Hard programming challenges in C++, Python and Java, using an in-browser Monaco code editor.
- Integrated the Judge0 API for sandboxed code execution, with automated batch evaluation against hidden test cases and verdicts for Accepted, Wrong Answer, TLE, Runtime Error and Compilation Error.
- Implemented JWT authentication, submission history and a progress dashboard with streaks, acceptance rate and activity charts.
- Built a leaderboard that ranks users by problems solved and difficulty-weighted score.
