"""Activitatea K – Backend API REST cu FastAPI și contracte OpenAPI (/docs, /openapi.json)."""

from typing import Any, Dict, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.config import FRONTEND_DIR, PROJECT_METADATA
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


class PredictRequest(BaseModel):
    train_number: str = Field(..., examples=["IR 1661"])
    travel_date: Optional[str] = Field(None, examples=["2026-12-30"])
    scenario: Optional[str] = Field("normal", examples=["normal", "ploaie_torentiala", "viscol_iarna", "canicula"])
    weather_override: Optional[Dict[str, Any]] = None


class SubscriptionRequest(BaseModel):
    train_number: str = Field(..., examples=["IR 1661"])
    threshold_minutes: float = Field(10.0, ge=1.0, le=120.0)
    channel: str = Field("in_app")
    label: Optional[str] = None


class EvaluateAlertsRequest(BaseModel):
    scenario: str = Field("normal", examples=["normal", "ploaie_torentiala", "viscol_iarna", "canicula"])


class ChatRequest(BaseModel):
    message: str = Field(..., examples=["Cât întârzie IR 1661?"])


class FeedbackRequest(BaseModel):
    rating_overall: int = Field(..., ge=1, le=5)
    rating_accuracy: int = Field(..., ge=1, le=5)
    rating_usability: int = Field(..., ge=1, le=5)
    user_profile: str = Field("student")
    comment: Optional[str] = Field(None, max_length=400)


def create_app() -> FastAPI:
    init_db()

    app = FastAPI(
        title="Predicția Întârzierii Trenurilor – API REST",
        description=(
            "API REST și platformă ML pentru predicția întârzierilor feroviare din România "
            "(proiect academic UNSTPB – contract OpenAPI 3.1)."
        ),
        version=PROJECT_METADATA["version"],
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health", tags=["Sistem"])
    def api_health():
        hist = get_historical_stats()
        ml = load_evaluation_report()
        return {
            "status": "ok",
            "server": "fastapi",
            "project": PROJECT_METADATA,
            "database_clean_trips": hist["total_clean_trips"],
            "ml_model": ml.get("selected_model"),
            "ml_mae_minutes": (ml.get("final_test_metrics") or {}).get("mae_minutes"),
            "ml_accuracy_pct": (ml.get("final_test_metrics") or {}).get("accuracy_within_5min_pct"),
        }

    @app.get("/api/stations", tags=["Orar Feroviar"])
    def api_stations():
        return {"stations": list_stations()}

    @app.get("/api/trains", tags=["Orar Feroviar"])
    def api_trains(
        origin: Optional[str] = Query(None),
        destination: Optional[str] = Query(None),
        q: Optional[str] = Query(None),
        train_type: Optional[str] = Query(None),
    ):
        trains = list_trains(origin=origin, destination=destination, query=q, train_type=train_type)
        return {"count": len(trains), "trains": trains}

    @app.get("/api/predict", tags=["Predicție ML"])
    def api_predict_get(
        train_number: str = Query(..., description="Numărul trenului, ex. IR 1661"),
        date: Optional[str] = Query(None, description="Data călătoriei YYYY-MM-DD"),
        scenario: str = Query("normal", description="normal | ploaie_torentiala | viscol_iarna | canicula"),
    ):
        try:
            override = SIMULATION_PRESETS.get(scenario)
            return predict_train_delay(train_number, travel_date=date, weather_override=override)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc))

    @app.post("/api/predict", tags=["Predicție ML"])
    def api_predict_post(body: PredictRequest):
        try:
            override = body.weather_override or SIMULATION_PRESETS.get(body.scenario or "normal")
            return predict_train_delay(body.train_number, travel_date=body.travel_date, weather_override=override)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc))

    @app.get("/api/external/validate", tags=["Flux Live API (M2)"])
    def api_external_validate(
        station: str = Query("BUC"),
        simulate_timeout: bool = Query(False),
    ):
        return validate_live_data_flow(station_code=station, simulate_timeout=simulate_timeout)

    @app.get("/api/alerts/subscriptions", tags=["Alerte & Notificări (O)"])
    def api_list_subs():
        return {"subscriptions": list_subscriptions()}

    @app.post("/api/alerts/subscriptions", tags=["Alerte & Notificări (O)"])
    def api_create_sub(body: SubscriptionRequest):
        try:
            sub = create_subscription(
                train_number=body.train_number,
                threshold_minutes=body.threshold_minutes,
                channel=body.channel,
                label=body.label,
            )
            return {"subscription": sub}
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    @app.delete("/api/alerts/subscriptions/{sub_id}", tags=["Alerte & Notificări (O)"])
    def api_delete_sub(sub_id: int):
        ok = delete_subscription(sub_id)
        if not ok:
            raise HTTPException(status_code=404, detail="Abonamentul nu a fost găsit.")
        return {"deleted": True, "id": sub_id}

    @app.post("/api/alerts/evaluate", tags=["Alerte & Notificări (O)"])
    def api_evaluate_alerts(body: EvaluateAlertsRequest):
        return evaluate_alerts(scenario=body.scenario)

    @app.get("/api/alerts/notifications", tags=["Alerte & Notificări (O)"])
    def api_list_notifs():
        notifs = list_notifications()
        unread = sum(1 for n in notifs if not n["is_read"])
        return {"unread_count": unread, "notifications": notifs}

    @app.post("/api/alerts/notifications/read", tags=["Alerte & Notificări (O)"])
    def api_read_notifs():
        updated = mark_all_notifications_read()
        return {"marked_read": updated}

    @app.post("/api/chat", tags=["Chatbot (P)"])
    def api_chat(body: ChatRequest):
        return answer_chat_message(body.message)

    @app.get("/api/analytics/operator", tags=["Operatori & Model ML (J)"])
    def api_operator_analytics():
        return get_operator_dashboard()

    @app.get("/api/feedback", tags=["Feedback GDPR (T)"])
    def api_get_feedback():
        return get_feedback_summary()

    @app.post("/api/feedback", tags=["Feedback GDPR (T)"])
    def api_post_feedback(body: FeedbackRequest):
        try:
            return submit_gdpr_feedback(
                rating_overall=body.rating_overall,
                rating_accuracy=body.rating_accuracy,
                rating_usability=body.rating_usability,
                user_profile=body.user_profile,
                comment=body.comment,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    if FRONTEND_DIR.exists():
        @app.get("/", include_in_schema=False)
        def serve_index():
            return FileResponse(str(FRONTEND_DIR / "index.html"))

        app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

    return app


app = create_app()
