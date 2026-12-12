from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from config import Config
from models import db


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    db.init_app(app)
    jwt = JWTManager(app)

    @jwt.unauthorized_loader
    def _missing(reason):
        return jsonify({"error": "Please log in first."}), 401

    @jwt.invalid_token_loader
    def _invalid(reason):
        return jsonify({"error": "Invalid session. Please log in again."}), 401

    @jwt.expired_token_loader
    def _expired(header, payload):
        return jsonify({"error": "Session expired. Please log in again."}), 401

    from routes.auth import bp as auth_bp
    from routes.problems import bp as problems_bp
    from routes.submissions import bp as submissions_bp
    from routes.stats import bp as stats_bp

    for bp in (auth_bp, problems_bp, submissions_bp, stats_bp):
        app.register_blueprint(bp, url_prefix="/api")

    @app.get("/api/health")
    def health():
        return {"status": "ok", "judge_mode": app.config["JUDGE_MODE"]}

    with app.app_context():
        db.create_all()

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True, port=5000)
