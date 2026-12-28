"""Server HTTP fallback bazat pe biblioteca standard Python, cu același contract REST ca FastAPI."""

import json
import mimetypes
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, Optional
from urllib.parse import parse_qs, unquote, urlparse

from backend.config import APP_HOST, APP_PORT, FRONTEND_DIR, PROJECT_METADATA
from backend.core.alerts_service import (
    SIMULATION_PRESETS,
    create_subscription,
    delete_subscription,
    evaluate_alerts,
    list_notifications,
    list_subscriptions,
    mark_all_notifications_read,
)
from backend.core.analytics_service import (
    get_feedback_summary,
    get_operator_dashboard,
    submit_gdpr_feedback,
)
from backend.core.chatbot_service import answer_chat_message
from backend.core.database import get_historical_stats, init_db, list_stations, list_trains
from backend.core.external_apis import validate_live_data_flow
from backend.core.ml_service import load_evaluation_report, predict_train_delay


OPENAPI_SPEC = {
    "openapi": "3.1.0",
    "info": {
        "title": "Predicția Întârzierii Trenurilor – API REST",
        "version": PROJECT_METADATA["version"],
        "description": "Contract OpenAPI 3.1 pentru estimarea întârzierilor feroviare în România.",
    },
    "paths": {
        "/api/health": {"get": {"tags": ["Sistem"], "summary": "Starea sistemului și metrici generale"}},
        "/api/stations": {"get": {"tags": ["Orar Feroviar"], "summary": "Lista gărilor feroviare"}},
        "/api/trains": {"get": {"tags": ["Orar Feroviar"], "summary": "Căutare trenuri după rută sau filtru"}},
        "/api/predict": {
            "get": {"tags": ["Predicție ML"], "summary": "Estimare întârziere pentru un tren"},
            "post": {"tags": ["Predicție ML"], "summary": "Estimare întârziere cu parametri avansați"},
        },
        "/api/external/validate": {
            "get": {"tags": ["Surse de Date Live"], "summary": "Verificare conectivitate surse publice externe"}
        },
        "/api/alerts/subscriptions": {
            "get": {"tags": ["Alerte"], "summary": "Lista abonamentelor active de alerte"},
            "post": {"tags": ["Alerte"], "summary": "Creare abonament de alertă"},
        },
        "/api/alerts/subscriptions/{sub_id}": {
            "delete": {"tags": ["Alerte"], "summary": "Ștergere abonament de alertă"},
        },
        "/api/alerts/evaluate": {"post": {"tags": ["Alerte"], "summary": "Evaluare alerte și simulare scenarii meteo"}},
        "/api/alerts/notifications": {"get": {"tags": ["Alerte"], "summary": "Lista notificărilor generate"}},
        "/api/alerts/notifications/read": {"post": {"tags": ["Alerte"], "summary": "Marcare notificări ca citite"}},
        "/api/chat": {"post": {"tags": ["Chatbot"], "summary": "Interogare asistent conversațional"}},
        "/api/analytics/operator": {
            "get": {"tags": ["Analiză Operatori"], "summary": "Dashboard operațional și evaluare ML"}
        },
        "/api/feedback": {
            "get": {"tags": ["Feedback"], "summary": "Rezumat evaluări anonime"},
            "post": {"tags": ["Feedback"], "summary": "Trimitere feedback anonim (GDPR)"},
        },
    },
}


class RailAPIHandler(BaseHTTPRequestHandler):
    db_path: Optional[Path] = None

    def log_message(self, format: str, *args: Any) -> None:
        return

    def _send_json(self, status: int, data: Any) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(raw)

    def _send_file(self, file_path: Path) -> None:
        if not file_path.exists() or not file_path.is_file():
            self._send_json(404, {"detail": "Resursa nu a fost găsită."})
            return
        mime, _ = mimetypes.guess_type(str(file_path))
        content = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", f"{mime or 'application/octet-stream'}; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw.strip() else {}

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = {k: v[0] for k, v in parse_qs(parsed.query).items()}
        dbp = self.db_path

        try:
            if path in ("/", "/index.html"):
                self._send_file(FRONTEND_DIR / "index.html")
                return
            if path.startswith("/static/"):
                rel = unquote(path[len("/static/"):])
                if ".." in rel or "\\" in rel or rel.startswith("/"):
                    self._send_json(403, {"detail": "Acces interzis."})
                    return
                candidate = (FRONTEND_DIR / rel).resolve()
                try:
                    candidate.relative_to(FRONTEND_DIR.resolve())
                except ValueError:
                    self._send_json(403, {"detail": "Acces interzis."})
                    return
                self._send_file(candidate)
                return
            if path == "/openapi.json":
                self._send_json(200, OPENAPI_SPEC)
                return
            if path == "/docs":
                html = (
                    "<!doctype html><html lang='ro'><head><meta charset='utf-8'><title>OpenAPI Docs</title>"
                    "<style>body{font-family:system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;}"
                    "pre{background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:8px;overflow:auto;}</style></head>"
                    "<body><h1>OpenAPI 3.1 – Predicția Întârzierii Trenurilor</h1>"
                    "<p>Pentru Swagger UI interactiv, instalați dependențele din <code>requirements.txt</code>.</p>"
                    f"<pre>{json.dumps(OPENAPI_SPEC, indent=2, ensure_ascii=False)}</pre></body></html>"
                ).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(html)))
                self.end_headers()
                self.wfile.write(html)
                return
            if path == "/api/health":
                hist = get_historical_stats(dbp)
                ml = load_evaluation_report()
                self._send_json(200, {
                    "status": "ok",
                    "server": "stdlib_fallback",
                    "project": PROJECT_METADATA,
                    "database_clean_trips": hist["total_clean_trips"],
                    "ml_model": ml.get("selected_model"),
                    "ml_mae_minutes": (ml.get("final_test_metrics") or {}).get("mae_minutes"),
                    "ml_accuracy_pct": (ml.get("final_test_metrics") or {}).get("accuracy_within_5min_pct"),
                })
                return
            if path == "/api/stations":
                self._send_json(200, {"stations": list_stations(dbp)})
                return
            if path == "/api/trains":
                trains = list_trains(
                    origin=qs.get("origin"),
                    destination=qs.get("destination"),
                    query=qs.get("q"),
                    train_type=qs.get("train_type"),
                    db_path=dbp,
                )
                self._send_json(200, {"count": len(trains), "trains": trains})
                return
            if path == "/api/predict":
                train_num = qs.get("train_number", "")
                if not train_num:
                    self._send_json(400, {"detail": "Parametrul 'train_number' este obligatoriu."})
                    return
                override = SIMULATION_PRESETS.get(qs.get("scenario", "normal"))
                pred = predict_train_delay(train_num, travel_date=qs.get("date"), weather_override=override, db_path=dbp)
                self._send_json(200, pred)
                return
            if path == "/api/external/validate":
                sim = qs.get("simulate_timeout", "false").lower() in ("1", "true", "yes")
                res = validate_live_data_flow(station_code=qs.get("station", "BUC"), simulate_timeout=sim, db_path=dbp)
                self._send_json(200, res)
                return
            if path == "/api/alerts/subscriptions":
                self._send_json(200, {"subscriptions": list_subscriptions(dbp)})
                return
            if path == "/api/alerts/notifications":
                notifs = list_notifications(db_path=dbp)
                unread = sum(1 for n in notifs if not n["is_read"])
                self._send_json(200, {"unread_count": unread, "notifications": notifs})
                return
            if path == "/api/analytics/operator":
                self._send_json(200, get_operator_dashboard(dbp))
                return
            if path == "/api/feedback":
                self._send_json(200, get_feedback_summary(dbp))
                return
            self._send_json(404, {"detail": f"Endpoint inexistent: {path}"})
        except ValueError as exc:
            self._send_json(404, {"detail": str(exc)})
        except Exception as exc:
            self._send_json(500, {"detail": str(exc)})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        dbp = self.db_path
        try:
            body = self._read_json_body()
            if path == "/api/predict":
                override = body.get("weather_override") or SIMULATION_PRESETS.get(body.get("scenario", "normal"))
                try:
                    pred = predict_train_delay(
                        body["train_number"],
                        travel_date=body.get("travel_date"),
                        weather_override=override,
                        db_path=dbp,
                    )
                except ValueError as exc:
                    self._send_json(404, {"detail": str(exc)})
                    return
                self._send_json(200, pred)
                return
            if path == "/api/alerts/subscriptions":
                sub = create_subscription(
                    train_number=body["train_number"],
                    threshold_minutes=float(body.get("threshold_minutes", 10.0)),
                    channel=body.get("channel", "in_app"),
                    label=body.get("label"),
                    db_path=dbp,
                )
                self._send_json(200, {"subscription": sub})
                return
            if path == "/api/alerts/evaluate":
                res = evaluate_alerts(scenario=body.get("scenario", "normal"), db_path=dbp)
                self._send_json(200, res)
                return
            if path == "/api/alerts/notifications/read":
                updated = mark_all_notifications_read(dbp)
                self._send_json(200, {"marked_read": updated})
                return
            if path == "/api/chat":
                self._send_json(200, answer_chat_message(body.get("message", ""), db_path=dbp))
                return
            if path == "/api/feedback":
                res = submit_gdpr_feedback(
                    rating_overall=int(body["rating_overall"]),
                    rating_accuracy=int(body["rating_accuracy"]),
                    rating_usability=int(body["rating_usability"]),
                    user_profile=body.get("user_profile", "student"),
                    comment=body.get("comment"),
                    db_path=dbp,
                )
                self._send_json(200, res)
                return
            self._send_json(404, {"detail": f"Endpoint POST inexistent: {path}"})
        except (ValueError, KeyError, TypeError) as exc:
            self._send_json(400, {"detail": str(exc)})
        except Exception as exc:
            self._send_json(500, {"detail": str(exc)})

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        match = re.match(r"^/api/alerts/subscriptions/(\d+)$", parsed.path)
        if match:
            sub_id = int(match.group(1))
            ok = delete_subscription(sub_id, self.db_path)
            if not ok:
                self._send_json(404, {"detail": "Abonamentul nu a fost găsit."})
                return
            self._send_json(200, {"deleted": True, "id": sub_id})
            return
        self._send_json(404, {"detail": f"Endpoint DELETE inexistent: {parsed.path}"})


def start_stdlib_server(host: str = APP_HOST, port: int = APP_PORT, db_path: Optional[Path] = None) -> ThreadingHTTPServer:
    init_db(db_path)
    handler_cls = type("BoundRailAPIHandler", (RailAPIHandler,), {"db_path": db_path})
    return ThreadingHTTPServer((host, port), handler_cls)


if __name__ == "__main__":
    srv = start_stdlib_server()
    print(f"Server HTTP pornit pe http://localhost:{APP_PORT}")
    srv.serve_forever()
