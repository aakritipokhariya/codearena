from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from sqlalchemy import case, func

from models import Problem, Submission, db

bp = Blueprint("problems", __name__)

DIFF_ORDER = {"Easy": 0, "Medium": 1, "Hard": 2}


def current_user_id_optional():
    try:
        verify_jwt_in_request(optional=True)
        ident = get_jwt_identity()
        return int(ident) if ident else None
    except Exception:
        return None


def acceptance_map():
    rows = (
        db.session.query(
            Submission.problem_id,
            func.count(Submission.id),
            func.sum(case((Submission.status == "Accepted", 1), else_=0)),
        )
        .group_by(Submission.problem_id)
        .all()
    )
    return {pid: (int(acc or 0), int(total)) for pid, total, acc in rows}


@bp.get("/problems")
def list_problems():
    uid = current_user_id_optional()
    solved, attempted = set(), set()
    if uid:
        for pid, status in db.session.query(Submission.problem_id, Submission.status).filter_by(user_id=uid):
            attempted.add(pid)
            if status == "Accepted":
                solved.add(pid)

    acc = acceptance_map()
    q = Problem.query
    difficulty = request.args.get("difficulty")
    if difficulty in DIFF_ORDER:
        q = q.filter_by(difficulty=difficulty)

    problems = sorted(q.all(), key=lambda p: (DIFF_ORDER.get(p.difficulty, 9), p.id))
    out = []
    for p in problems:
        d = p.to_summary()
        a, t = acc.get(p.id, (0, 0))
        d["acceptance"] = round(a * 100 / t, 1) if t else None
        d["submissions"] = t
        d["status"] = "solved" if p.id in solved else ("attempted" if p.id in attempted else None)
        out.append(d)
    return jsonify({"problems": out})


@bp.get("/problems/<slug>")
def get_problem(slug):
    p = Problem.query.filter_by(slug=slug).first()
    if not p:
        return jsonify({"error": "Problem not found"}), 404
    data = p.to_detail()
    uid = current_user_id_optional()
    data["solved"] = bool(
        uid and Submission.query.filter_by(user_id=uid, problem_id=p.id, status="Accepted").first()
    )
    return jsonify({"problem": data})
