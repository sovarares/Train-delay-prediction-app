"""Serviciu de analiză operațională (flux gări, rute, operatori) și feedback anonim GDPR."""

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

from backend.config import ETL_AUDIT_PATH, PROJECT_METADATA
from backend.core.database import db_session, get_historical_stats
from backend.core.ml_service import load_evaluation_report


def get_operator_dashboard(db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Agregă metricile istorice și operaționale pentru analiza pe gări, rute și operatori."""
    with db_session(db_path) as conn:
        station_rows = conn.execute(
            """
            SELECT s.code, s.name, s.region, s.platforms, s.daily_passengers,
                   COUNT(h.trip_id) AS trips_count,
                   ROUND(AVG(h.delay_minutes), 2) AS avg_delay_min,
                   ROUND(SUM(CASE WHEN h.delay_minutes > 15 THEN 1 ELSE 0 END) * 100.0 / MAX(COUNT(h.trip_id), 1), 1) AS severe_pct
            FROM stations s
            LEFT JOIN historical_trips h ON h.origin_code = s.code OR h.destination_code = s.code
            GROUP BY s.code
            HAVING trips_count > 0
            ORDER BY avg_delay_min DESC
            LIMIT 10
            """
        ).fetchall()

        route_rows = conn.execute(
            """
            SELECT h.origin_code || ' -> ' || h.destination_code AS route_code,
                   so.name || ' -> ' || sd.name AS route_name,
                   COUNT(*) AS trips_count,
                   ROUND(AVG(h.delay_minutes), 2) AS avg_delay_min,
                   ROUND(MAX(h.delay_minutes), 1) AS max_delay_min,
                   ROUND(SUM(CASE WHEN h.delay_minutes <= 5 THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS on_time_pct
            FROM historical_trips h
            JOIN stations so ON so.code = h.origin_code
            JOIN stations sd ON sd.code = h.destination_code
            GROUP BY h.origin_code, h.destination_code
            ORDER BY avg_delay_min DESC
            LIMIT 10
            """
        ).fetchall()

        hourly_rows = conn.execute(
            """
            SELECT departure_hour,
                   COUNT(*) AS trips_count,
                   ROUND(AVG(delay_minutes), 2) AS avg_delay_min
            FROM historical_trips
            GROUP BY departure_hour
            ORDER BY departure_hour ASC
            """
        ).fetchall()

        op_rows = conn.execute(
            """
            SELECT operator,
                   COUNT(*) AS trips_count,
                   ROUND(AVG(delay_minutes), 2) AS avg_delay_min,
                   ROUND(SUM(CASE WHEN delay_minutes <= 5 THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS on_time_pct
            FROM historical_trips
            GROUP BY operator
            ORDER BY avg_delay_min ASC
            """
        ).fetchall()

    stations_flow = []
    for r in station_rows:
        item = dict(r)
        pax_per_platform = item["daily_passengers"] / max(1, item["platforms"])
        congestion_score = round(min(100.0, (pax_per_platform / 35.0) * 0.6 + item["avg_delay_min"] * 3.1), 1)
        item["congestion_index"] = congestion_score
        item["recommendation"] = (
            "Alocare personal suplimentar și informare pe peroane"
            if congestion_score >= 65
            else ("Monitorizare activă în orele de vârf" if congestion_score >= 45 else "Flux normal de călători")
        )
        stations_flow.append(item)

    etl_audit = json.loads(ETL_AUDIT_PATH.read_text(encoding="utf-8")) if ETL_AUDIT_PATH.exists() else {}
    ml_report = load_evaluation_report()
    fb_summary = get_feedback_summary(db_path)

    return {
        "historical_stats": get_historical_stats(db_path),
        "etl_audit": etl_audit,
        "ml_evaluation": ml_report,
        "stations_flow": stations_flow,
        "top_delayed_routes": [dict(r) for r in route_rows],
        "hourly_profile": [dict(r) for r in hourly_rows],
        "operator_comparison": [dict(r) for r in op_rows],
        "feedback_summary": fb_summary,
        "project_metadata": PROJECT_METADATA,
    }


def submit_gdpr_feedback(
    rating_overall: int,
    rating_accuracy: int,
    rating_usability: int,
    user_profile: str = "student",
    comment: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Salvează o evaluare complet anonimă (fără date cu caracter personal)."""
    for val in (rating_overall, rating_accuracy, rating_usability):
        if isinstance(val, bool) or not isinstance(val, int) or not (1 <= val <= 5):
            raise ValueError("Rating-urile trebuie să fie numere întregi între 1 și 5.")

    allowed_profiles = {"student", "navetist", "turist", "calator_ocazional", "operator"}
    profile = user_profile if user_profile in allowed_profiles else "student"
    clean_comment = (comment or "").strip()[:400]

    with db_session(db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO feedback_gdpr
            (rating_overall, rating_accuracy, rating_usability, user_profile, comment, submitted_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                rating_overall,
                rating_accuracy,
                rating_usability,
                profile,
                clean_comment,
                datetime.now(timezone.utc).isoformat(),
            ),
        )
        fb_id = cur.lastrowid

    summary = get_feedback_summary(db_path)
    return {"id": fb_id, "gdpr_anonymous": True, "summary": summary}


def get_feedback_summary(db_path: Optional[Path] = None) -> Dict[str, Any]:
    with db_session(db_path) as conn:
        agg = conn.execute(
            """
            SELECT COUNT(*) AS responses,
                   ROUND(AVG(rating_overall), 2) AS avg_overall,
                   ROUND(AVG(rating_accuracy), 2) AS avg_accuracy,
                   ROUND(AVG(rating_usability), 2) AS avg_usability
            FROM feedback_gdpr
            """
        ).fetchone()
        recent = conn.execute(
            """
            SELECT id, rating_overall, rating_accuracy, rating_usability, user_profile, comment, submitted_at
            FROM feedback_gdpr
            ORDER BY id DESC LIMIT 8
            """
        ).fetchall()

    avg_overall = float(agg["avg_overall"] or 0.0)
    responses = int(agg["responses"] or 0)
    return {
        "total_responses": responses,
        "avg_overall_rating": avg_overall,
        "avg_accuracy_rating": float(agg["avg_accuracy"] or 0.0),
        "avg_usability_rating": float(agg["avg_usability"] or 0.0),
        "target_rating": 4.0,
        "target_met": responses >= 5 and avg_overall >= 4.0,
        "gdpr_notice": "Toate răspunsurile sunt colectate complet anonim (nu se stochează nume, e-mail sau adrese IP).",
        "recent_feedback": [dict(r) for r in recent],
    }
