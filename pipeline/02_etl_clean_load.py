"""Activitatea F (Milestone M1) – Curățare date, validare integritate și încărcare ETL în BD.

Verificări automate conform Planului de Calitate:
- Eliminare duplicate (pe trip_id + cheie naturală trip_date + train_number)
- Imputare valori lipsă meteo (mediană pe lună/regiune)
- Filtrare outlieri invalizi (delay < 0 sau delay > 180 min)
- Validare volum minim >= 5.000 curse curate
- Export raport de audit M1 (data/etl_audit_report.json)
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.config import DB_PATH, ETL_AUDIT_PATH, RAW_DATA_PATH
from backend.core.database import db_session, init_db


def classify_severity(delay_min: float) -> str:
    if delay_min <= 5.0:
        return "La timp"
    if delay_min <= 15.0:
        return "Moderată"
    return "Mare"


def run_etl(raw_path: Path = RAW_DATA_PATH, db_path: Path = DB_PATH) -> dict:
    if not raw_path.exists():
        raise FileNotFoundError(f"Fișierul brut nu există: {raw_path}. Rulați mai întâi 01_extract_data.py.")

    df_raw = pd.read_csv(raw_path)
    raw_count = len(df_raw)

    # 1. Eliminare duplicate exacte si duplicate pe (trip_date, train_number)
    df = df_raw.drop_duplicates(subset=["trip_id"]).drop_duplicates(subset=["trip_date", "train_number"]).copy()
    duplicates_removed = raw_count - len(df)

    # 2. Detectare si eliminare outlieri invalizi pe delay_minutes
    invalid_mask = (df["delay_minutes"].isna()) | (df["delay_minutes"] < 0) | (df["delay_minutes"] > 180)
    outliers_removed = int(invalid_mask.sum())
    df = df.loc[~invalid_mask].copy()

    # 3. Imputare valori lipsa pe parametri meteo (mediana pe luna)
    missing_before = int(df[["temperature_c", "precipitation_mm", "wind_speed_kmh", "snow_cm", "visibility_km"]].isna().sum().sum())
    for col in ["temperature_c", "precipitation_mm", "wind_speed_kmh", "snow_cm", "visibility_km"]:
        df[col] = df.groupby("month")[col].transform(lambda s: s.fillna(s.median()))
        df[col] = df[col].fillna(df[col].median())
    missing_after = int(df[["temperature_c", "precipitation_mm", "wind_speed_kmh", "snow_cm", "visibility_km"]].isna().sum().sum())

    # 4. Etichetare clasa severitate
    df["severity_class"] = df["delay_minutes"].apply(classify_severity)

    clean_count = len(df)
    assert clean_count >= 5000, f"Neconformitate M1: volum insuficient ({clean_count} < 5.000 curse)!"

    # 5. Incarcare ETL in baza de date SQLite
    init_db(db_path)
    columns = [
        "trip_id", "trip_date", "train_number", "train_type", "operator",
        "origin_code", "destination_code", "departure_hour", "day_of_week",
        "month", "is_weekend", "is_rush_hour", "distance_km", "stops_count",
        "corridor_risk", "temperature_c", "precipitation_mm", "wind_speed_kmh",
        "snow_cm", "visibility_km", "prev_trip_delay_min", "delay_minutes",
        "severity_class",
    ]
    records = [tuple(row) for row in df[columns].itertuples(index=False, name=None)]

    with db_session(db_path) as conn:
        conn.execute("DELETE FROM historical_trips")
        conn.executemany(
            f"INSERT INTO historical_trips ({', '.join(columns)}) VALUES ({', '.join(['?'] * len(columns))})",
            records,
        )
        db_count = conn.execute("SELECT COUNT(*) FROM historical_trips").fetchone()[0]

    audit_report = {
        "milestone": "M1 – Bază de date constituită",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "raw_records": raw_count,
        "duplicates_removed": duplicates_removed,
        "outliers_removed": outliers_removed,
        "missing_values_imputed": missing_before,
        "remaining_missing_values": missing_after,
        "clean_records_loaded": db_count,
        "target_min_records": 5000,
        "m1_passed": db_count >= 5000 and missing_after == 0,
        "delay_summary": {
            "mean_min": round(float(df["delay_minutes"].mean()), 2),
            "median_min": round(float(df["delay_minutes"].median()), 2),
            "p90_min": round(float(df["delay_minutes"].quantile(0.90)), 2),
            "max_min": round(float(df["delay_minutes"].max()), 2),
        },
        "severity_counts": df["severity_class"].value_counts().to_dict(),
    }

    ETL_AUDIT_PATH.write_text(json.dumps(audit_report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[Activitatea F / M1] ETL finalizat cu succes: {db_count} curse curate în {db_path}")
    print(f"                     Duplicate eliminate: {duplicates_removed} | Outlieri eliminați: {outliers_removed} | Valori imputate: {missing_before}")
    return audit_report


if __name__ == "__main__":
    run_etl()
