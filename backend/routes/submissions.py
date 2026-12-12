from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from judge import LANGUAGES, VERDICTS, JudgeError, evaluate, run_custom
from models import Problem, Submission, TestCase, db

bp = Blueprint("submissions", __name__)

MAX_CODE = 64 * 1024


def _validate(data):
    code = data.get("code") or ""
    language = data.get("language")
    if language not in LANGUAGES:
        return None, None, ("Choose a language: cpp, python or java.", 400)
    if not code.strip():
        return None, None, ("Code cannot be empty.", 400)
    if len(code) > MAX_CODE:
        return None, None, ("Code is too long (max 64 KB).", 400)
    return code, language, None


@bp.post("/run")
@jwt_required()
def run_code():
    """Run code against custom input (no saving)."""
    data = request.get_json(silent=True) or {}
    code, language, err = _validate(data)
    if err:
        return jsonify({"error": err[0]}), err[1]
    try:
        res = run_custom(code, language, data.get("input") or "")
    except JudgeError as e:
        return jsonify({"error": str(e)}), 502
    return jsonify(
        {
            "status": "Finished" if res["status"] == "OK" else VERDICTS[res["status"]],
            "stdout": res["stdout"][:10000],
            "stderr": res["stderr"][:5000],
            "time_ms": res["time_ms"],
        }
    )


@bp.post("/submit")
@jwt_required()
def submit():
    uid = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    code, language, err = _validate(data)
    if err:
        return jsonify({"error": err[0]}), err[1]
    problem = db.session.get(Problem, data.get("problem_id") or 0)
    if not problem:
        return jsonify({"error": "Problem not found."}), 404

    cases = problem.test_cases.order_by(TestCase.is_sample.desc(), TestCase.id).all()
    if not cases:
        return jsonify({"error": "This problem has no test cases yet."}), 400

    try:
        result = evaluate(code, language, cases)
    except JudgeError as e:
        return jsonify({"error": str(e)}), 502

    first_solve = (
        result["status"] == "Accepted"
        and not Submission.query.filter_by(user_id=uid, problem_id=problem.id, status="Accepted").first()
    )
    sub = Submission(
        user_id=uid,
        problem_id=problem.id,
        language=language,
        code=code,
        status=result["status"],
        passed=result["passed"],
        total=result["total"],
        runtime_ms=result["runtime_ms"],
    )
    db.session.add(sub)
    db.session.commit()
    result["submission_id"] = sub.id
    result["first_solve"] = first_solve
    return jsonify(result)


@bp.get("/submissions")
@jwt_required()
def my_submissions():
    uid = int(get_jwt_identity())
    q = Submission.query.filter_by(user_id=uid)
    if request.args.get("problem_id"):
        q = q.filter_by(problem_id=int(request.args["problem_id"]))
    limit = min(int(request.args.get("limit", 50)), 200)
    subs = q.order_by(Submission.created_at.desc(), Submission.id.desc()).limit(limit).all()
    return jsonify({"submissions": [s.to_dict() for s in subs]})


@bp.get("/submissions/<int:sid>")
@jwt_required()
def submission_detail(sid):
    uid = int(get_jwt_identity())
    sub = Submission.query.filter_by(id=sid, user_id=uid).first()
    if not sub:
        return jsonify({"error": "Submission not found"}), 404
    return jsonify({"submission": sub.to_dict(with_code=True)})
