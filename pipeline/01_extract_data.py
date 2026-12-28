"""Generare și colectare set de date istorice pentru curse feroviare și meteo (România).

Încearcă preluarea unui eșantion meteo din Open-Meteo Archive API; în absența conectivității,
folosește profiluri climatice sezoniere regionale pentru România. Setul brut include și
anomalii tipice colectării (duplicate, valori lipsă, outlieri) tratate ulterior în etapa ETL.
"""

import random
import sys
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pandas as pd
import requests

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.config import RAW_DATA_PATH
from backend.core.romania_rail_data import STATIONS_BY_CODE, TRAINS


def fetch_open_meteo_archive_sample(lat: float = 44.4466, lon: float = 26.0744) -> dict:
    """Preia opțional un eșantion zilnic meteo din Open-Meteo Archive (ultimele 365 de zile)."""
    end_d = date.today() - timedelta(days=5)
    start_d = end_d - timedelta(days=364)
    url = (
        "https://archive-api.open-meteo.com/v1/archive"
        f"?latitude={lat}&longitude={lon}"
        f"&start_date={start_d.isoformat()}&end_date={end_d.isoformat()}"
        "&daily=temperature_2m_mean,precipitation_sum,wind_speed_10m_max,snowfall_sum"
        "&timezone=Europe/Bucharest"
    )
    try:
        resp = requests.get(url, timeout=4.0)
        resp.raise_for_status()
        payload = resp.json()
        daily = payload.get("daily", {})
        if daily.get("time"):
            mapping = {}
            for i, dt_str in enumerate(daily["time"]):
                mapping[dt_str] = {
                    "temp": daily["temperature_2m_mean"][i],
                    "precip": daily["precipitation_sum"][i],
                    "wind": daily["wind_speed_10m_max"][i],
                    "snow": daily["snowfall_sum"][i],
                }
            return mapping
    except Exception:
        pass
    return {}


def seasonal_weather_ro(month: int, region: str, rng: np.random.Generator) -> dict:
    """Generează parametri meteo sezonieri realisti pe luni și regiuni ale României."""
    monthly_base_temp = {
        1: -1.5, 2: 0.8, 3: 6.2, 4: 12.2, 5: 17.5, 6: 22.0,
        7: 25.0, 8: 24.5, 9: 18.2, 10: 11.8, 11: 5.2, 12: 0.0,
    }
    region_offset = {
        "Munte": -4.2, "Moldova": -1.4, "Transilvania": -1.6,
        "Centru": -2.0, "Litoral": 1.6, "Sud": 1.1, "Sud-Est": 1.0,
        "Sud-Vest": 1.4, "Vest": 0.9,
    }.get(region, 0.0)

    temp = monthly_base_temp[month] + region_offset + rng.normal(0, 4.5)
    # Episoade ocazionale de caniculă vara și ger iarna
    if month in (7, 8) and rng.random() < 0.14:
        temp = float(rng.uniform(33.5, 39.0))
    elif month in (12, 1, 2) and rng.random() < 0.12:
        temp = float(rng.uniform(-14.0, -7.2))

    rain_prob = 0.22 if month in (5, 6, 10, 11, 12, 1, 2) else 0.14
    if rng.random() < rain_prob:
        if rng.random() < 0.16:
            precip = float(np.round(rng.uniform(14.0, 32.0), 1))
        else:
            precip = float(np.round(rng.exponential(scale=4.5), 1))
    else:
        precip = 0.0

    snow = 0.0
    if temp <= 1.0 and (precip > 0.5 or (month in (12, 1, 2) and rng.random() < 0.12)):
        base_snow = max(precip, float(rng.uniform(2.0, 9.0)))
        snow = float(np.round(min(28.0, base_snow * rng.uniform(0.7, 1.4)), 1))

    wind = float(np.round(max(2.0, rng.gamma(shape=2.2, scale=6.2) + (12.0 if precip > 12 or snow > 4 else 0.0)), 1))

    visibility = 10.0
    if precip > 10 or snow > 3:
        visibility = float(np.round(max(0.8, 6.2 - 0.16 * precip - 0.22 * snow + rng.normal(0, 0.4)), 1))
    elif temp < 3 and rng.random() < 0.10:
        visibility = float(np.round(rng.uniform(1.5, 4.5), 1))

    return {
        "temperature_c": round(float(temp), 1),
        "precipitation_mm": round(min(55.0, precip), 1),
        "wind_speed_kmh": round(min(85.0, wind), 1),
        "snow_cm": round(snow, 1),
        "visibility_km": round(float(visibility), 1),
    }


def extract_raw_dataset(seed: int = 42) -> Path:
    rng = np.random.default_rng(seed)
    random.seed(seed)

    archive_weather = fetch_open_meteo_archive_sample()
    archive_source = "open_meteo_archive+regional_model" if archive_weather else "regional_climatic_ro_model"

    end_date = date.today() - timedelta(days=5)
    num_days = 365
    start_date = end_date - timedelta(days=num_days - 1)

    rows = []
    trip_counter = 1
    prev_delay_by_train = {t["train_number"]: 1.5 for t in TRAINS}

    for day_idx in range(num_days):
        curr_date = start_date + timedelta(days=day_idx)
        dt_str = curr_date.isoformat()
        dow = curr_date.weekday()
        month = curr_date.month
        is_weekend = 1 if dow >= 5 else 0

        for train in TRAINS:
            # Eșantionăm ~43% din zile pe an (~155 curse/tren => ~5.550 curse brute unice pe toate anotimpurile)
            if rng.random() > 0.43:
                continue

            origin_st = STATIONS_BY_CODE[train["origin"]]
            dep_hour = int(train["departure_time"].split(":")[0])
            is_rush = 1 if (6 <= dep_hour <= 9 or 16 <= dep_hour <= 19) else 0

            weather = seasonal_weather_ro(month, origin_st["region"], rng)
            if dt_str in archive_weather and archive_weather[dt_str]["temp"] is not None:
                aw = archive_weather[dt_str]
                reg_delta = {
                    "Munte": -3.5, "Moldova": -1.2, "Transilvania": -1.5,
                    "Centru": -1.8, "Litoral": 1.2, "Sud": 0.0,
                }.get(origin_st["region"], 0.0)
                if aw["temp"] is not None and -15 <= float(aw["temp"]) <= 42:
                    # Combinăm observația reală cu variația regională păstrând episoadele extreme simulate
                    if -7.0 <= weather["temperature_c"] <= 33.0:
                        weather["temperature_c"] = round(float(aw["temp"]) + reg_delta + rng.normal(0, 1.0), 1)
                if aw["precip"] is not None and weather["precipitation_mm"] < 14.0:
                    weather["precipitation_mm"] = round(max(0.0, float(aw["precip"]) * rng.uniform(0.7, 1.2)), 1)
                if aw["wind"] is not None and weather["wind_speed_kmh"] < 38.0:
                    weather["wind_speed_kmh"] = round(max(2.0, float(aw["wind"]) * 0.75 + rng.normal(0, 2.0)), 1)
                if aw["snow"] is not None and float(aw["snow"]) > 0:
                    weather["snow_cm"] = round(max(weather["snow_cm"], float(aw["snow"])), 1)

            # Calibrare realistă pentru rețeaua feroviară din România:
            # Pe vreme normală: ~45-55% la timp (<=5 min), ~25-35% moderată (6-15 min), ~15-20% mare (>15 min).
            type_base = {"IC": 0.1, "IR": 0.5, "RE": 0.4, "R": 0.7}.get(train["train_type"], 0.5)
            operator_factor = {
                "CFR Călători": 1.0,
                "Softrans": 0.58,
                "Astra Trans Carpatic": 0.82,
                "Regio Călători": 0.75,
            }.get(train["operator"], 1.0)

            dist_over = max(0.0, (train["distance_km"] - 210.0) / 100.0)
            distance_effect = (dist_over ** 1.24) * 1.52 * (train["corridor_risk"] ** 1.50)
            stops_effect = max(0, train["stops_count"] - 8) * 0.08
            rush_effect = 1.5 if is_rush else 0.0
            weekend_effect = 1.2 if dow in (4, 6) else (-0.6 if dow == 5 else 0.0)

            # Impact meteo accentuat în condiții severe (ploaie torențială, viscol, caniculă > 33°C, ger < -7°C)
            precip = weather["precipitation_mm"]
            snow = weather["snow_cm"]
            wind = weather["wind_speed_kmh"]
            temp = weather["temperature_c"]
            vis = weather["visibility_km"]

            weather_effect = (
                (0.55 * precip if precip >= 3.0 else 0.10 * precip)
                + (0.025 * (precip ** 2) if precip > 10.0 else 0.0)
                + 1.85 * snow
                + max(0.0, wind - 30.0) * 0.35
                + (7.5 if temp < -7.0 else 0.0)
                + (9.5 if temp > 33.0 else 0.0)
                + max(0.0, 4.0 - vis) * 1.6
            )

            prev_delay = prev_delay_by_train[train["train_number"]]
            carryover_effect = 0.14 * min(prev_delay, 25.0)

            # Componentă aleatoare realistă pentru variația operațională zilnică
            # + ~4.5% incidente feroviare neprevăzute aleatorii (+11 până la +22 min, independente de meteo:
            # restricții temporare de viteză, defecțiuni macaz/semnalizare, așteptare corespondențe)
            op_sigma = 1.15 + 0.14 * weather_effect
            noise = rng.normal(0.0, op_sigma)
            incident_delay = float(rng.uniform(11.0, 22.0)) if rng.random() < 0.045 else 0.0
            raw_delay = (
                (type_base + distance_effect + stops_effect) * operator_factor
                + rush_effect
                + weekend_effect
                + weather_effect
                + carryover_effect
                + noise
                + incident_delay
            )
            delay_min = round(float(max(0.0, min(110.0, raw_delay))), 1)
            prev_delay_by_train[train["train_number"]] = delay_min

            rows.append({
                "trip_id": f"RO-{trip_counter:06d}",
                "trip_date": dt_str,
                "train_number": train["train_number"],
                "train_type": train["train_type"],
                "operator": train["operator"],
                "origin_code": train["origin"],
                "destination_code": train["destination"],
                "departure_hour": dep_hour,
                "day_of_week": dow,
                "month": month,
                "is_weekend": is_weekend,
                "is_rush_hour": is_rush,
                "distance_km": train["distance_km"],
                "stops_count": train["stops_count"],
                "corridor_risk": train["corridor_risk"],
                "temperature_c": weather["temperature_c"],
                "precipitation_mm": weather["precipitation_mm"],
                "wind_speed_kmh": weather["wind_speed_kmh"],
                "snow_cm": weather["snow_cm"],
                "visibility_km": weather["visibility_km"],
                "prev_trip_delay_min": round(float(prev_delay), 1),
                "delay_minutes": delay_min,
                "data_source": archive_source,
            })
            trip_counter += 1

    df = pd.DataFrame(rows)

    # Anomalii realiste introduse în setul brut pentru validarea etapei de curățare ETL
    duplicates = df.sample(n=140, random_state=seed)
    missing_idx = df.sample(n=95, random_state=seed + 1).index
    df.loc[missing_idx[:45], "temperature_c"] = np.nan
    df.loc[missing_idx[45:75], "wind_speed_kmh"] = np.nan
    df.loc[missing_idx[75:], "visibility_km"] = np.nan

    outlier_idx = df.sample(n=35, random_state=seed + 2).index
    df.loc[outlier_idx[:15], "delay_minutes"] = -18.0
    df.loc[outlier_idx[15:], "delay_minutes"] = 520.0

    df_raw = pd.concat([df, duplicates], ignore_index=True)
    RAW_DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    df_raw.to_csv(RAW_DATA_PATH, index=False, encoding="utf-8")

    print(f"[Extract] {len(df_raw)} inregistrari brute salvate in {RAW_DATA_PATH} (sursa: {archive_source})")
    return RAW_DATA_PATH


if __name__ == "__main__":
    extract_raw_dataset()
