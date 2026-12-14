# MoveDaily Fitness Tracker

Run `python3 server.py` in this directory and open http://127.0.0.1:8000. Python 3.8+ is sufficient. Create an account on the login page, add a goal, and sign out. Signing back in restores today's goals. The calendar day follows the server's local timezone.

The local Python server serves the HTML app and JSON API together. SQLite creates fitness.sqlite3 beside server.py on first run. Set FITNESS_DB to use another database path or PORT to change the port. Keep the database when restarting. This server is intended for local development.

| Method | Path | Input or result |
| --- | --- | --- |
| POST | /api/register | Email and password, creates account and session |
| POST | /api/login | Email and password, starts session |
| GET | /api/me | Signed-in account email |
| GET | /api/summary | Account totals and planned minutes for the last seven local calendar days |
| GET | /api/goals | Today's goals for the signed-in account |
| POST | /api/goals | Activity and integer target in minutes, returns updated list |
| POST | /api/logout | Empty JSON object, invalidates session |

POST requests require JSON. Passwords use salted PBKDF2 hashes. The browser receives an HTTP-only session cookie valid for seven days.

Dashboard cards, the seven-day chart, and profile totals reflect saved goals. Minutes represent planned activity. Bootstrap is included locally. Earlier browser-only demo goals stay in their original browser storage. The react directory is a separate component example.
