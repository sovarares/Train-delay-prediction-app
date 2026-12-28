"""Serviciu pentru abonamente de alerte, evaluarea pragurilor și scenarii meteo simulate."""

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.core.database import db_session, get_train
from backend.core.ml_service import predict_train_delay


SIMULATION_PRESETS = {
    "normal": None,
    "ploaie_torentiala": {
        "temperature_c": 11.0,
        "precipitation_mm": 24.0,
        "wind_speed_kmh": 44.0,
        "snow_cm": 0.0,
        "visibility_km": 2.0,
        "condition_label": "Ploaie torențială (simulare)",
    },
    "viscol_iarna": {
        "temperature_c": -9.5,
        "precipitation_mm": 12.0,
        "wind_speed_kmh": 58.0,
        "snow_cm": 14.0,
        "visibility_km": 1.2,
        "condition_label": "Viscol și ninsoare abundentă (simulare)",
    },
    "canicula": {
        "temperature_c": 37.5,
        "precipitation_mm": 0.0,
        "wind_speed_kmh": 14.0,
        "snow_cm": 0.0,
        "visibility_km": 9.5,
        "condition_label": "Caniculă extremă – restricții de viteză pe șină (simulare)",
    },
}


def create_subscription(
    train_number: str,
    threshold_minutes: float = 10.0,
    channel: str = "in_app",
    label: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    train = get_train(train_number, db_path)
    if not train:
        raise ValueError(f"Trenul '{train_number}' nu există în catalog.")
    if threshold_minutes < 1 or threshold_minutes > 120:
        raise ValueError("Pragul de alertă trebuie să fie între 1 și 120 minute.")

    now = datetime.now(timezone.utc).isoformat()
    with db_session(db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO alert_subscriptions
            (train_number, threshold_minutes, channel, label, active, created_at)
            VALUES (?, ?, ?, ?, 1, ?)
            """,
            (
                train["train_number"],
                float(threshold_minutes),
                channel,
                label or f"{train['train_number']} ({train['origin_name']} -> {train['destination_name']})",
                now,
            ),
        )
        sub_id = cur.lastrowid
        row = conn.execute("SELECT * FROM alert_subscriptions WHERE id = ?", (sub_id,)).fetchone()
    return dict(row)


def list_subscriptions(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM alert_subscriptions WHERE active = 1 ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


def delete_subscription(sub_id: int, db_path: Optional[Path] = None) -> bool:
    with db_session(db_path) as conn:
        cur = conn.execute("DELETE FROM alert_subscriptions WHERE id = ?", (sub_id,))
        return cur.rowcount > 0


def list_notifications(limit: int = 30, db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM alert_notifications ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
    return [dict(r) for r in rows]


def mark_all_notifications_read(db_path: Optional[Path] = None) -> int:
    with db_session(db_path) as conn:
        cur = conn.execute("UPDATE alert_notifications SET is_read = 1 WHERE is_read = 0")
        return cur.rowcount


def evaluate_alerts(
    scenario: str = "normal",
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Evaluează abonamentele active față de predicția curentă sau un scenariu meteo simulat."""
    weather_override = SIMULATION_PRESETS.get(scenario)
    subs = list_subscriptions(db_path)
    triggered = []
    checked = 0

    for sub in subs:
        checked += 1
        pred = predict_train_delay(sub["train_number"], weather_override=weather_override, db_path=db_path)
        delay_min = pred["prediction"]["delay_minutes"]
        threshold = float(sub["threshold_minutes"])

        if delay_min >= threshold:
            sev_label = pred["prediction"]["severity"]["label"]
            msg = (
                f"Alertă {sub['train_number']} ({pred['train']['origin_name']} -> {pred['train']['destination_name']}): "
                f"întârziere estimată de {delay_min} min (prag: {threshold} min). "
                f"Sosire estimată: {pred['train']['estimated_arrival']}. "
                f"Meteo: {pred['weather']['condition_label']}."
            )
            now = datetime.now(timezone.utc).isoformat()
            with db_session(db_path) as conn:
                cur = conn.execute(
                    """
                    INSERT INTO alert_notifications
                    (subscription_id, train_number, predicted_delay_min, threshold_minutes, severity, message, is_read, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
                    """,
                    (sub["id"], sub["train_number"], delay_min, threshold, sev_label, msg, now),
                )
                notif = dict(
                    conn.execute("SELECT * FROM alert_notifications WHERE id = ?", (cur.lastrowid,)).fetchone()
                )
            triggered.append(notif)

    return {
        "scenario": scenario,
        "subscriptions_checked": checked,
        "alerts_triggered": len(triggered),
        "triggered_notifications": triggered,
    }
