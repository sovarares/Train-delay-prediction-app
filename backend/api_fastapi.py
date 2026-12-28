"""API REST FastAPI pentru predicția întârzierilor feroviare și analiza operațională."""

from typing import Any, Dict, List, Optional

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
    train_number: str = Field(..., description="Codul trenului (ex. IR 1661)", examples=["IR 1661"])
    travel_date: Optional[str] = Field(None, description="Data călătoriei (YYYY-MM-DD)", examples=["2026-12-30"])
    scenario: Optional[str] = Field(
        "normal",
        description="Scenariu meteo: normal, ploaie_torentiala, viscol_iarna sau canicula",
        examples=["normal"],
    )
    weather_override: Optional[Dict[str, Any]] = Field(None, description="Parametri meteo personalizați (opțional)")


class SubscriptionRequest(BaseModel):
    train_number: str = Field(..., description="Codul trenului monitorizat", examples=["IR 1661"])
    threshold_minutes: float = Field(
        10.0,
        description="Prag minim de întârziere în minute (1–120)",
        json_schema_extra={"minimum": 1.0, "maximum": 120.0},
    )
    channel: str = Field("in_app", description="Canalul de notificare")
    label: Optional[str] = Field(None, description="Etichetă opțională pentru abonament")


class EvaluateAlertsRequest(BaseModel):
    scenario: str = Field(
        "normal",
        description="Scenariu meteo folosit la verificarea alertelor",
        examples=["normal", "ploaie_torentiala", "viscol_iarna", "canicula"],
    )


class ChatRequest(BaseModel):
    message: Optional[str] = Field("", description="Întrebarea utilizatorului în limba română", examples=["Cât întârzie IR 1661?"])


class FeedbackRequest(BaseModel):
    rating_overall: int = Field(..., description="Evaluare generală (1-5)", json_schema_extra={"minimum": 1, "maximum": 5})
    rating_accuracy: int = Field(..., description="Acuratețea percepută a estimărilor (1-5)", json_schema_extra={"minimum": 1, "maximum": 5})
    rating_usability: int = Field(..., description="Ușurință în utilizare (1-5)", json_schema_extra={"minimum": 1, "maximum": 5})
    user_profile: str = Field("student", description="Profil utilizator: student, navetist, turist, operator")
    comment: Optional[str] = Field(None, max_length=400, description="Observații opționale (anonime)")


class HealthResponse(BaseModel):
    status: str = Field(..., examples=["ok"])
    server: str = Field(..., examples=["fastapi"])
    project: Dict[str, Any]
    database_clean_trips: int = Field(..., description="Numărul total de curse curate din SQLite", examples=[5635])
    ml_model: Optional[str] = Field(None, description="Modelul ML selectat", examples=["XGBoost"])
    ml_mae_minutes: Optional[float] = Field(None, description="Eroarea medie absolută pe setul de test (minute)", examples=[2.35])
    ml_accuracy_pct: Optional[float] = Field(None, description="Acuratețea estimărilor în toleranța ±5 minute (%)", examples=[91.4])


class SeverityInfo(BaseModel):
    label: str = Field(..., examples=["La timp"])
    code: str = Field(..., description="on_time | moderate | severe", examples=["on_time"])
    color: str = Field(..., examples=["#15803d"])


class TrainSummary(BaseModel):
    train_number: str = Field(..., examples=["IR 1631"])
    train_type: str = Field(..., examples=["IR"])
    operator: str = Field(..., examples=["CFR Călători"])
    origin_code: str = Field(..., examples=["BUC"])
    origin_name: str = Field(..., examples=["București Nord"])
    destination_code: str = Field(..., examples=["BV"])
    destination_name: str = Field(..., examples=["Brașov"])
    departure_time: str = Field(..., examples=["07:45"])
    scheduled_arrival: str = Field(..., examples=["10:15"])
    estimated_arrival: str = Field(..., examples=["10:19"])
    distance_km: float = Field(..., examples=[166.0])
    stops_count: int = Field(..., examples=[5])


class PredictionMetrics(BaseModel):
    delay_minutes: float = Field(..., description="Întârzierea estimată în minute", examples=[3.8])
    confidence_interval_min: List[float] = Field(..., description="Interval estimat (±MAE) [min, max] în minute", examples=[[1.5, 6.1]])
    probability_delay_gt5_pct: float = Field(..., description="Probabilitatea estimată ca întârzierea să depășească 5 minute (%)", examples=[37.2])
    severity: SeverityInfo
    model_used: str = Field(..., examples=["XGBoost"])
    model_mae_minutes: float = Field(..., examples=[2.35])
    model_accuracy_pct: float = Field(..., examples=[91.4])


class WeatherInfo(BaseModel):
    station_code: str = Field(..., examples=["BUC"])
    source: str = Field(..., examples=["Open-Meteo Live"])
    temperature_c: float = Field(..., examples=[8.4])
    precipitation_mm: float = Field(..., examples=[0.0])
    wind_speed_kmh: float = Field(..., examples=[9.5])
    snow_cm: float = Field(..., examples=[0.0])
    visibility_km: float = Field(..., examples=[10.0])
    condition_label: str = Field(..., examples=["Cer senin / parțial noros"])


class ContributingFactor(BaseModel):
    factor: str = Field(..., examples=["Condiții meteo favorabile la plecare – fără restricții"])
    impact: str = Field(..., examples=["Favorabil"])
    direction: str = Field(..., description="increase | decrease | neutral", examples=["decrease"])
    detail: str = Field(..., examples=["Cer senin (8.4°C, vânt 9.5 km/h) – fără penalizare meteo."])


class RecentTripPoint(BaseModel):
    trip_date: str = Field(..., description="Data cursei (YYYY-MM-DD)", examples=["2026-12-23"])
    delay_minutes: float = Field(..., description="Întârzierea înregistrată (minute)", examples=[3.2])


class PredictResponse(BaseModel):
    train: TrainSummary
    travel_date: str = Field(..., examples=["2026-12-28"])
    prediction: PredictionMetrics
    weather: WeatherInfo
    contributing_factors: List[ContributingFactor]
    recent_history: List[RecentTripPoint] = Field(default_factory=list, description="Ultimele 7 curse din baza de date pentru acest tren")


class ChatResponse(BaseModel):
    reply: str = Field(..., description="Răspunsul asistentului în format Markdown", examples=["**IR 1661** (CFR Călători): întârziere estimată +6.4 min."])
    intent: str = Field(..., description="Intenția detectată", examples=["train_prediction"])
    suggestions: List[str] = Field(default_factory=list, description="Întrebări sugerate pentru continuare")
    train_number: Optional[str] = Field(None, examples=["IR 1661"])
    data: Optional[PredictResponse] = Field(None, description="Obiectul complet de predicție atunci când întrebarea vizează un tren")


def create_app() -> FastAPI:
    init_db()

    app = FastAPI(
        title="Predicția Întârzierii Trenurilor – API REST",
        description=(
            "API REST pentru estimarea întârzierilor feroviare în România folosind modele ML "
            "și date publice deschise (Open-Meteo, data.gov.ro). Proiect studențesc UNSTPB."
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

    @app.get(
        "/api/health",
        tags=["Sistem"],
        summary="Starea sistemului și metrici generale",
        description="Returnează starea serverului, numărul de curse curate din SQLite și performanța modelului ML activ.",
        response_model=HealthResponse,
    )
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

    @app.get(
        "/api/stations",
        tags=["Orar Feroviar"],
        summary="Lista gărilor feroviare",
        description="Returnează catalogul gărilor din România, cu coordonate GPS, număr de peroane și flux estimat.",
    )
    def api_stations():
        return {"stations": list_stations()}

    @app.get(
        "/api/trains",
        tags=["Orar Feroviar"],
        summary="Căutare trenuri după rută sau filtru",
        description="Filtrează trenurile după gara de plecare, destinație, rang (IC, IR, RE, R) sau căutare liberă.",
    )
    def api_trains(
        origin: Optional[str] = Query(None, description="Codul sau numele gării de plecare"),
        destination: Optional[str] = Query(None, description="Codul sau numele gării de destinație"),
        q: Optional[str] = Query(None, description="Text de căutare (număr tren, oraș, operator)"),
        train_type: Optional[str] = Query(None, description="Rangul trenului: IC, IR, RE sau R"),
    ):
        trains = list_trains(origin=origin, destination=destination, query=q, train_type=train_type)
        return {"count": len(trains), "trains": trains}

    @app.get(
        "/api/predict",
        tags=["Predicție ML"],
        summary="Estimare întârziere pentru un tren",
        description="Calculează întârzierea estimată în minute, intervalul de încredere, vremea la plecare, factorii explicabili și istoricul recent.",
        response_model=PredictResponse,
    )
    def api_predict_get(
        train_number: str = Query(..., description="Numărul trenului, ex. IR 1661"),
        date: Optional[str] = Query(None, description="Data călătoriei în format YYYY-MM-DD"),
        scenario: str = Query("normal", description="Scenariu meteo: normal, ploaie_torentiala, viscol_iarna, canicula"),
    ):
        try:
            override = SIMULATION_PRESETS.get(scenario)
            return predict_train_delay(train_number, travel_date=date, weather_override=override)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc))

    @app.post(
        "/api/predict",
        tags=["Predicție ML"],
        summary="Estimare întârziere cu parametri avansați",
        description="Calculează predicția ML acceptând un scenariu predefinit sau un set personalizat de parametri meteo.",
        response_model=PredictResponse,
    )
    def api_predict_post(body: PredictRequest):
        try:
            override = body.weather_override or SIMULATION_PRESETS.get(body.scenario or "normal")
            return predict_train_delay(body.train_number, travel_date=body.travel_date, weather_override=override)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc))

    @app.get(
        "/api/external/validate",
        tags=["Surse de Date Live"],
        summary="Verificare conectivitate surse publice externe",
        description="Testează conectivitatea, validarea JSON și mecanismele de fallback/cache pentru Open-Meteo, wttr.in și data.gov.ro.",
    )
    def api_external_validate(
        station: str = Query("BUC", description="Codul gării pentru interogarea meteo (ex. BUC, BV, IS)"),
        simulate_timeout: bool = Query(False, description="Simulează indisponibilitatea API-urilor externe pentru testarea cache-ului"),
    ):
        return validate_live_data_flow(station_code=station, simulate_timeout=simulate_timeout)

    @app.get(
        "/api/alerts/subscriptions",
        tags=["Alerte"],
        summary="Lista abonamentelor active de alerte",
        description="Returnează toate trenurile monitorizate și pragurile de întârziere configurate.",
    )
    def api_list_subs():
        return {"subscriptions": list_subscriptions()}

    @app.post(
        "/api/alerts/subscriptions",
        tags=["Alerte"],
        summary="Creare abonament de alertă",
        description="Înregistrează o alertă automată pentru un tren atunci când estimarea ML depășește pragul stabilit.",
    )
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

    @app.delete(
        "/api/alerts/subscriptions/{sub_id}",
        tags=["Alerte"],
        summary="Ștergere abonament de alertă",
        description="Elimină un abonament de alertă după identificatorul său.",
    )
    def api_delete_sub(sub_id: int):
        ok = delete_subscription(sub_id)
        if not ok:
            raise HTTPException(status_code=404, detail="Abonamentul nu a fost găsit.")
        return {"deleted": True, "id": sub_id}

    @app.post(
        "/api/alerts/evaluate",
        tags=["Alerte"],
        summary="Evaluare alerte și simulare scenarii meteo",
        description="Rulează predicția ML pentru toate abonamentele active și generează notificări unde pragul este depășit.",
    )
    def api_evaluate_alerts(body: EvaluateAlertsRequest):
        return evaluate_alerts(scenario=body.scenario)

    @app.get(
        "/api/alerts/notifications",
        tags=["Alerte"],
        summary="Lista notificărilor generate",
        description="Returnează ultimele notificări declanșate de sistemul de alerte și numărul celor necitite.",
    )
    def api_list_notifs():
        notifs = list_notifications()
        unread = sum(1 for n in notifs if not n["is_read"])
        return {"unread_count": unread, "notifications": notifs}

    @app.post(
        "/api/alerts/notifications/read",
        tags=["Alerte"],
        summary="Marcare notificări ca citite",
        description="Marchează toate notificările curente din centrul de alerte ca fiind citite.",
    )
    def api_read_notifs():
        updated = mark_all_notifications_read()
        return {"marked_read": updated}

    @app.post(
        "/api/chat",
        tags=["Chatbot"],
        summary="Interogare asistent conversațional",
        description="Răspunde în limba română la întrebări despre trenuri, rute, acuratețea modelului ML, alerte și surse de date.",
        response_model=ChatResponse,
    )
    def api_chat(body: ChatRequest):
        return answer_chat_message(body.message or "")

    @app.get(
        "/api/analytics/operator",
        tags=["Analiză Operatori"],
        summary="Dashboard operațional și evaluare ML",
        description="Returnează fluxul de călători pe gări, indicele de congestie, topul rutelor întârziate, profilul orar, comparația operatorilor și raportul ML cu analiza Pareto.",
    )
    def api_operator_analytics():
        return get_operator_dashboard()

    @app.get(
        "/api/feedback",
        tags=["Feedback"],
        summary="Rezumat evaluări anonime",
        description="Returnează mediile evaluărilor anonime primite de la utilizatori și lista celor mai recente observații.",
    )
    def api_get_feedback():
        return get_feedback_summary()

    @app.post(
        "/api/feedback",
        tags=["Feedback"],
        summary="Trimitere feedback anonim (GDPR)",
        description="Înregistrează o evaluare complet anonimă, fără colectarea numelui, e-mailului sau adresei IP.",
    )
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
