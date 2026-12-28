"""Etapa ETL: curățare date brute, validare integritate și încărcare în SQLite.

Operații aplicate:
- Eliminare duplicate pe trip_id și pe cheia naturală (trip_date, train_number)
- Eliminare outlieri invalizi (întârziere < 0 sau > 180 minute)
- Imputare valori lipsă pe coloanele meteo folosind mediana lunară
- Validare volum minim (>= 5.000 curse curate) și export raport audit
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
        raise FileNotFoundError(f"Fișierul brut nu există: {raw_path}. Rulează mai întâi 01_extract_data.py.")

    df_raw = pd.read_csv(raw_path)
    raw_count = len(df_raw)

    df = (
        df_raw.drop_duplicates(subset=["trip_id"])
        .drop_duplicates(subset=["trip_date", "train_number"])
        .copy()
    )
    duplicates_removed = raw_count - len(df)

    invalid_mask = (df["delay_minutes"].isna()) | (df["delay_minutes"] < 0) | (df["delay_minutes"] > 180)
    outliers_removed = int(invalid_mask.sum())
    df = df.loc[~invalid_mask].copy()

    weather_cols = ["temperature_c", "precipitation_mm", "wind_speed_kmh", "snow_cm", "visibility_km"]
    missing_before = int(df[weather_cols].isna().sum().sum())
    for col in weather_cols:
        df[col] = df.groupby("month")[col].transform(lambda s: s.fillna(s.median()))
        df[col] = df[col].fillna(df[col].median())
    missing_after = int(df[weather_cols].isna().sum().sum())

    df["severity_class"] = df["delay_minutes"].apply(classify_severity)

    clean_count = len(df)
    if clean_count < 5000:
        raise ValueError(f"Volum insuficient după curățare: {clean_count} < 5.000 curse.")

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

    normal_mask = (
        (df["precipitation_mm"] < 5.0)
        & (df["snow_cm"] < 0.5)
        & (df["wind_speed_kmh"] < 35.0)
        & (df["temperature_c"] >= -7.0)
        & (df["temperature_c"] <= 33.0)
    )
    normal_df = df.loc[normal_mask]
    normal_dist = (
        (normal_df["severity_class"].value_counts(normalize=True) * 100.0).round(1).to_dict()
        if len(normal_df) > 0
        else {}
    )

    audit_report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "raw_records": raw_count,
        "duplicates_removed": duplicates_removed,
        "outliers_removed": outliers_removed,
        "missing_values_imputed": missing_before,
        "remaining_missing_values": missing_after,
        "clean_records_loaded": db_count,
        "target_min_records": 5000,
        "validation_passed": db_count >= 5000 and missing_after == 0,
        "delay_summary": {
            "mean_min": round(float(df["delay_minutes"].mean()), 2),
            "median_min": round(float(df["delay_minutes"].median()), 2),
            "p90_min": round(float(df["delay_minutes"].quantile(0.90)), 2),
            "max_min": round(float(df["delay_minutes"].max()), 2),
        },
        "severity_counts": df["severity_class"].value_counts().to_dict(),
        "normal_weather_distribution_pct": normal_dist,
    }

    ETL_AUDIT_PATH.write_text(json.dumps(audit_report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[ETL] {db_count} curse curate incarcate in {db_path}")
    print(
        f"[ETL] Duplicate eliminate: {duplicates_removed} | Outlieri eliminati: {outliers_removed} "
        f"| Valori imputate: {missing_before}"
    )
    print(f"[ETL] Distributie vreme normala (%): {normal_dist}")
    return audit_report


if __name__ == "__main__":
    run_etl()
