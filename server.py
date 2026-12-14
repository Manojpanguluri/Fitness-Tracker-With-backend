"""MoveDaily local web app. Run with python3 server.py."""
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from http import HTTPStatus
from pathlib import Path
from wsgiref.simple_server import make_server

ROOT = Path(__file__).resolve().parent
DATABASE = os.environ.get("FITNESS_DB", ROOT / "fitness.sqlite3")
ASSETS = set("index.html profile.html login.html logout.html style.css bootstrap.min.css bootstrap.bundle.min.js api.js auth.js login.js logout.js script.js".split())
SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt BLOB NOT NULL, digest BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
 token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS goals (
 id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users,
 day TEXT NOT NULL, activity TEXT NOT NULL, target INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS goals_by_day ON goals(user_id, day);
"""


class Problem(Exception):
    def __init__(self, status, message):
        self.status = status
        super().__init__(message)


def route(db, path, method, data, token, headers):
    if (path, method) in {("/api/register", "POST"), ("/api/login", "POST")}:
        email, password = data.get("email"), data.get("password")
        if not isinstance(email, str) or not isinstance(password, str):
            raise Problem(400, "Enter an email address and password.")
        email = email.strip().lower()
        if len(email) > 254 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise Problem(400, "Enter a valid email address.")
        registering = path == "/api/register"
        if registering and not 8 <= len(password) <= 256:
            raise Problem(400, "Use a password between 8 and 256 characters.")
        row = db.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
        salt = secrets.token_bytes(16) if registering or not row else row["salt"]
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600000)
        if registering:
            try:
                user_id = db.execute("INSERT INTO users(email,salt,digest) VALUES(?,?,?)",
                                     (email, salt, digest)).lastrowid
            except sqlite3.IntegrityError:
                raise Problem(409, "An account already exists for this email.")
        elif row and hmac.compare_digest(row["digest"], digest):
            user_id = row["id"]
        else:
            raise Problem(401, "Incorrect email or password.")
        new_token = secrets.token_hex(32)
        db.execute("DELETE FROM sessions WHERE expires <= ? OR token=?", (time.time(), token))
        db.execute("INSERT INTO sessions VALUES(?,?,?)",
                   (hashlib.sha256(new_token.encode()).hexdigest(), user_id, int(time.time()) + 604800))
        headers.append(("Set-Cookie", f"session={new_token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800"))
        return {"email": email}

    if path == "/api/logout" and method == "POST":
        db.execute("DELETE FROM sessions WHERE token=?", (token,))
        headers.append(("Set-Cookie", "session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"))
        return {}

    user = db.execute("""SELECT users.* FROM users JOIN sessions ON users.id=sessions.user_id
                         WHERE token=? AND expires>?""", (token, time.time())).fetchone()
    if not user:
        raise Problem(401, "Please log in.")
    if path == "/api/me" and method == "GET":
        return {"email": user["email"]}
    if path == "/api/summary" and method == "GET":
        totals = db.execute("""SELECT count(*) AS goals, count(DISTINCT day) AS days,
                               coalesce(sum(target),0) AS minutes FROM goals WHERE user_id=?""",
                            (user["id"],)).fetchone()
        week = db.execute("""SELECT day, sum(target) AS minutes FROM goals
                             WHERE user_id=? AND day BETWEEN date('now','localtime','-6 days')
                             AND date('now','localtime') GROUP BY day""", (user["id"],))
        return {**dict(totals), "week": dict(week),
                "today": db.execute("SELECT date('now','localtime')").fetchone()[0]}
    if path == "/api/goals" and method in ("GET", "POST"):
        if method == "POST":
            activity, target = data.get("activity"), data.get("target")
            if activity not in ("Walking", "Running", "Cycling", "Yoga") or type(target) is not int or not 1 <= target <= 1440:
                raise Problem(400, "Choose a listed activity and enter 1–1440 whole minutes.")
            db.execute("INSERT INTO goals(user_id,day,activity,target) VALUES(?,date('now','localtime'),?,?)",
                       (user["id"], activity, target))
        return [dict(row) for row in db.execute(
            "SELECT activity,target FROM goals WHERE user_id=? AND day=date('now','localtime') ORDER BY id",
            (user["id"],))]
    raise Problem(404, "Unknown endpoint.")


def app(env, start_response):
    path, method = env["PATH_INFO"], env["REQUEST_METHOD"]
    asset = path[1:] or "index.html"
    headers = [("Cache-Control", "no-store")]
    status = 200
    if asset in ASSETS and method == "GET":
        body = (ROOT / asset).read_bytes()
        mime = mimetypes.guess_type(asset)[0] or "application/octet-stream"
    else:
        mime = "application/json"
        try:
            if not path.startswith("/api/"):
                raise Problem(404, "Page not found.")
            data = {}
            if method == "POST":
                if env.get("CONTENT_TYPE", "").split(";")[0] != "application/json":
                    raise Problem(415, "Send JSON.")
                length = int(env.get("CONTENT_LENGTH") or 0)
                if not 0 < length <= 8192:
                    raise Problem(400, "Invalid request size.")
                data = json.loads(env["wsgi.input"].read(length))
                if not isinstance(data, dict):
                    raise Problem(400, "Expected a JSON object.")
            match = re.search(r"(?:^|;\s*)session=([0-9a-f]{64})(?:;|$)", env.get("HTTP_COOKIE", ""))
            token = hashlib.sha256(match[1].encode()).hexdigest() if match else ""
            with closing(sqlite3.connect(DATABASE)) as db, db:
                db.row_factory = sqlite3.Row
                result = route(db, path, method, data, token, headers)
        except Problem as exc:
            status, result = exc.status, {"error": str(exc)}
        except (ValueError, UnicodeError, RecursionError):
            status, result = 400, {"error": "Invalid request data."}
        body = json.dumps(result).encode()
    start_response(f"{status} {HTTPStatus(status).phrase}", headers + [("Content-Type", mime)])
    return [body]


if __name__ == "__main__":
    with closing(sqlite3.connect(DATABASE)) as db:
        db.executescript(SCHEMA)
    port = int(os.environ.get("PORT", "8000"))
    with make_server("127.0.0.1", port, app) as server:
        print(f"MoveDaily: http://127.0.0.1:{port}", flush=True)
        server.serve_forever()
