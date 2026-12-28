"""Serviciu de inferență ML și generare a factorilor explicabili pentru întârzieri."""

import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
import pandas as pd

from backend.config import EVAL_REPORT_PATH, MODEL_PATH
from backend.core.database import db_session, get_train
from backend.core.external_apis import fetch_weather_for_station


_MODEL_CACHE: Optional[Dict[str, Any]] = None
_MODEL_MTIME: Optional[float] = None


def load_model_bundle() -> Dict[str, Any]:
    global _MODEL_CACHE, _MODEL_MTIME
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Modelul ML nu există la {MODEL_PATH}. Rulează pipeline/03_train_evaluate_ml.py.")
    mtime = MODEL_PATH.stat().st_mtime
    if _MODEL_CACHE is None or _MODEL_MTIME != mtime:
        _MODEL_CACHE = joblib.load(MODEL_PATH)
        _MODEL_MTIME = mtime
    return _MODEL_CACHE


def load_evaluation_report() -> Dict[str, Any]:
    if not EVAL_REPORT_PATH.exists():
        return {"error": "Raportul de evaluare ML nu a fost generat încă."}
    return json.loads(EVAL_REPORT_PATH.read_text(encoding="utf-8"))


def _classify_severity(delay_min: float) -> Dict[str, str]:
    if delay_min <= 5.0:
        return {"label": "La timp", "code": "on_time", "color": "#15803d"}
    if delay_min <= 15.0:
        return {"label": "Întârziere moderată", "code": "moderate", "color": "#b45309"}
    return {"label": "Întârziere mare", "code": "severe", "color": "#b91c1c"}


def _estimate_arrival_time(scheduled_arrival: str, delay_min: float) -> str:
    try:
        dt = datetime.strptime(scheduled_arrival, "%H:%M")
        est = dt + timedelta(minutes=round(delay_min))
        return est.strftime("%H:%M")
    except Exception:
        return scheduled_arrival


def _get_recent_train_delay(train_number: str, db_path: Optional[Path] = None) -> float:
    with db_session(db_path) as conn:
        row = conn.execute(
            """
            SELECT AVG(delay_minutes) AS avg_d
            FROM (
                SELECT delay_minutes FROM historical_trips
                WHERE train_number = ?
                ORDER BY trip_date DESC LIMIT 5
            )
            """,
            (train_number,),
        ).fetchone()
    if row and row["avg_d"] is not None:
        return round(float(row["avg_d"]), 1)
    return 3.0


def _build_explanations(
    train: Dict[str, Any],
    weather: Dict[str, Any],
    dep_hour: int,
    prev_delay: float,
) -> List[Dict[str, str]]:
    factors = []
    if weather["snow_cm"] >= 1.0:
        factors.append({
            "factor": "Ninsoare sau polei pe traseu",
            "impact": "Ridicat",
            "detail": f"Strat/ninsoare {weather['snow_cm']} cm la {weather['temperature_c']}°C.",
        })
    if weather["precipitation_mm"] >= 4.0:
        factors.append({
            "factor": "Precipitații active",
            "impact": "Mediu-Ridicat",
            "detail": f"Ploaie de {weather['precipitation_mm']} mm/h în zona gării de plecare.",
        })
    if weather["wind_speed_kmh"] >= 35.0:
        factors.append({
            "factor": "Vânt puternic",
            "impact": "Mediu",
            "detail": f"Rafale de {weather['wind_speed_kmh']} km/h pot impune restricții de viteză.",
        })
    if weather["temperature_c"] > 33.0 or weather["temperature_c"] < -7.0:
        label = "Caniculă extremă (restricții șină)" if weather["temperature_c"] > 33.0 else "Ger accentuat"
        factors.append({
            "factor": label,
            "impact": "Ridicat",
            "detail": f"Temperatură măsurată: {weather['temperature_c']}°C.",
        })
    if 6 <= dep_hour <= 9 or 16 <= dep_hour <= 19:
        factors.append({
            "factor": "Interval orar de vârf",
            "impact": "Mediu",
            "detail": f"Plecare la ora {train['departure_time']} – trafic intens pe magistrală.",
        })
    if train["distance_km"] >= 400 or train["corridor_risk"] >= 1.25:
        factors.append({
            "factor": "Distanță lungă / coridor cu risc istoric",
            "impact": "Mediu",
            "detail": f"Rută de {int(train['distance_km'])} km cu {train['stops_count']} opriri.",
        })
    if prev_delay >= 8.0:
        factors.append({
            "factor": "Istoric recent de întârzieri",
            "impact": "Mediu",
            "detail": f"Media ultimelor 5 curse pe {train['train_number']} a fost {prev_delay} min.",
        })
    if not factors:
        factors.append({
            "factor": "Condiții optime de circulație",
            "impact": "Scăzut",
            "detail": f"Vreme favorabilă ({weather['condition_label']}) și coridor stabil.",
        })
    return factors[:4]


def predict_train_delay(
    train_number: str,
    travel_date: Optional[str] = None,
    weather_override: Optional[Dict[str, Any]] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Estimează întârzierea (minute), intervalul de încredere și factorii relevanți pentru un tren."""
    train = get_train(train_number, db_path)
    if not train:
        raise ValueError(f"Trenul '{train_number}' nu a fost găsit în baza de date.")

    if travel_date:
        try:
            dt_obj = datetime.strptime(travel_date, "%Y-%m-%d")
        except ValueError:
            dt_obj = datetime.now()
    else:
        dt_obj = datetime.now()

    weather = fetch_weather_for_station(train["origin_code"], db_path=db_path)
    if weather_override:
        weather = {
            **weather,
            **weather_override,
            "source": weather_override.get("source", "Scenariu meteo simulat"),
        }

    dep_hour = int(train["departure_time"].split(":")[0])
    dow = dt_obj.weekday()
    month = dt_obj.month
    is_weekend = 1 if dow >= 5 else 0
    is_rush = 1 if (6 <= dep_hour <= 9 or 16 <= dep_hour <= 19) else 0
    prev_delay = _get_recent_train_delay(train["train_number"], db_path)

    weather_sev_idx = (
        0.55 * float(weather["precipitation_mm"])
        + 1.85 * float(weather["snow_cm"])
        + max(0.0, float(weather["wind_speed_kmh"]) - 30.0) * 0.35
        + max(0.0, 4.0 - float(weather["visibility_km"])) * 1.6
    )
    extreme_temp = 1 if (float(weather["temperature_c"]) < -7.0 or float(weather["temperature_c"]) > 33.0) else 0

    feature_row = pd.DataFrame([{
        "departure_hour": dep_hour,
        "hour_sin": float(np.sin(2.0 * np.pi * dep_hour / 24.0)),
        "hour_cos": float(np.cos(2.0 * np.pi * dep_hour / 24.0)),
        "day_of_week": dow,
        "month": month,
        "is_weekend": is_weekend,
        "is_rush_hour": is_rush,
        "distance_km": float(train["distance_km"]),
        "stops_count": int(train["stops_count"]),
        "corridor_risk": float(train["corridor_risk"]),
        "temperature_c": float(weather["temperature_c"]),
        "precipitation_mm": float(weather["precipitation_mm"]),
        "wind_speed_kmh": float(weather["wind_speed_kmh"]),
        "snow_cm": float(weather["snow_cm"]),
        "visibility_km": float(weather["visibility_km"]),
        "prev_trip_delay_min": float(prev_delay),
        "weather_severity_index": float(weather_sev_idx),
        "extreme_temp_flag": extreme_temp,
        "train_type": train["train_type"],
        "operator": train["operator"],
        "origin_code": train["origin_code"],
        "destination_code": train["destination_code"],
    }])

    bundle = load_model_bundle()
    raw_pred = float(bundle["pipeline"].predict(feature_row)[0])
    predicted_delay = round(max(0.0, min(120.0, raw_pred)), 1)
    mae = float(bundle["test_metrics"]["mae_minutes"])
    ci_low = round(max(0.0, predicted_delay - mae), 1)
    ci_high = round(predicted_delay + mae, 1)
    severity = _classify_severity(predicted_delay)

    prob_delay_gt5 = round(float(100.0 / (1.0 + np.exp(-(predicted_delay - 5.0) / max(1.5, mae)))), 1)

    return {
        "train": {
            "train_number": train["train_number"],
            "train_type": train["train_type"],
            "operator": train["operator"],
            "origin_code": train["origin_code"],
            "origin_name": train["origin_name"],
            "destination_code": train["destination_code"],
            "destination_name": train["destination_name"],
            "departure_time": train["departure_time"],
            "scheduled_arrival": train["arrival_time"],
            "estimated_arrival": _estimate_arrival_time(train["arrival_time"], predicted_delay),
            "distance_km": train["distance_km"],
            "stops_count": train["stops_count"],
        },
        "travel_date": dt_obj.strftime("%Y-%m-%d"),
        "prediction": {
            "delay_minutes": predicted_delay,
            "confidence_interval_min": [ci_low, ci_high],
            "probability_delay_gt5_pct": prob_delay_gt5,
            "severity": severity,
            "model_used": bundle["model_name"],
            "model_mae_minutes": mae,
            "model_accuracy_pct": bundle["test_metrics"]["accuracy_within_5min_pct"],
        },
        "weather": {
            "station_code": weather["station_code"],
            "source": weather["source"],
            "temperature_c": weather["temperature_c"],
            "precipitation_mm": weather["precipitation_mm"],
            "wind_speed_kmh": weather["wind_speed_kmh"],
            "snow_cm": weather["snow_cm"],
            "visibility_km": weather["visibility_km"],
            "condition_label": weather["condition_label"],
        },
        "contributing_factors": _build_explanations(train, weather, dep_hour, prev_delay),
    }
