from collections import Counter, defaultdict
from datetime import datetime, timedelta

from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from models import POINTS, Problem, Submission, User, db

bp = Blueprint("stats", __name__)


def build_leaderboard():
    """Rank users by problems solved, then score, then who reached it first."""
    difficulty = {p.id: p.difficulty for p in Problem.query.all()}
    first_ac = {}  # (user, problem) -> earliest accepted time
    for uid, pid, ts in (
        db.session.query(Submission.user_id, Submission.problem_id, Submission.created_at)
        .filter(Submission.status == "Accepted")
        .all()
    ):
        key = (uid, pid)
        if key not in first_ac or ts < first_ac[key]:
            first_ac[key] = ts

    stats = defaultdict(lambda: {"solved": 0, "score": 0, "easy": 0, "medium": 0, "hard": 0, "last": None})
    for (uid, pid), ts in first_ac.items():
        s = stats[uid]
        d = difficulty.get(pid, "Easy")
        s["solved"] += 1
        s["score"] += POINTS.get(d, 0)
        s[d.lower()] += 1
        s["last"] = ts if s["last"] is None or ts > s["last"] else s["last"]

    sub_counts = dict(db.session.query(Submission.user_id, db.func.count(Submission.id)).group_by(Submission.user_id).all())
    users = User.query.all()
    rows = []
    for u in users:
        s = stats[u.id]
        rows.append(
            {
                "user_id": u.id,
                "username": u.username,
                "solved": s["solved"],
                "score": s["score"],
                "easy": s["easy"],
                "medium": s["medium"],
                "hard": s["hard"],
                "submissions": sub_counts.get(u.id, 0),
                "_last": s["last"] or datetime.max,
            }
        )
    rows.sort(key=lambda r: (-r["solved"], -r["score"], r["_last"], r["username"].lower()))
    for i, r in enumerate(rows, 1):
        r["rank"] = i
        r.pop("_last")
    return rows


@bp.get("/leaderboard")
def leaderboard():
    return jsonify({"leaderboard": build_leaderboard()[:100]})


@bp.get("/dashboard")
@jwt_required()
def dashboard():
    uid = int(get_jwt_identity())
    user = db.session.get(User, uid)
    subs = Submission.query.filter_by(user_id=uid).order_by(Submission.created_at.desc()).all()

    problems = Problem.query.all()
    totals = Counter(p.difficulty for p in problems)
    by_id = {p.id: p for p in problems}
    solved_ids = {s.problem_id for s in subs if s.status == "Accepted"}
    solved = Counter(by_id[pid].difficulty for pid in solved_ids if pid in by_id)

    accepted = sum(1 for s in subs if s.status == "Accepted")
    languages = Counter(s.language for s in subs)
    verdicts = Counter(s.status for s in subs)

    # activity over the last 30 days
    today = datetime.utcnow().date()
    days = [(today - timedelta(days=i)) for i in range(29, -1, -1)]
    per_day = Counter(s.created_at.date() for s in subs if s.created_at)
    activity = [{"date": d.isoformat(), "count": per_day.get(d, 0)} for d in days]

    # streak of consecutive days with at least one submission (ending today or yesterday)
    streak, d = 0, today
    if per_day.get(d, 0) == 0:
        d -= timedelta(days=1)
    while per_day.get(d, 0) > 0:
        streak += 1
        d -= timedelta(days=1)

    board = build_leaderboard()
    me = next((r for r in board if r["user_id"] == uid), None)

    return jsonify(
        {
            "user": user.to_dict(),
            "rank": me["rank"] if me else None,
            "total_users": len(board),
            "score": me["score"] if me else 0,
            "solved": {
                "total": len(solved_ids),
                "Easy": solved.get("Easy", 0),
                "Medium": solved.get("Medium", 0),
                "Hard": solved.get("Hard", 0),
            },
            "totals": {
                "total": len(problems),
                "Easy": totals.get("Easy", 0),
                "Medium": totals.get("Medium", 0),
                "Hard": totals.get("Hard", 0),
            },
            "submissions": len(subs),
            "accepted": accepted,
            "acceptance_rate": round(accepted * 100 / len(subs), 1) if subs else 0,
            "streak": streak,
            "languages": dict(languages),
            "verdicts": dict(verdicts),
            "activity": activity,
            "recent": [s.to_dict() for s in subs[:10]],
        }
    )
