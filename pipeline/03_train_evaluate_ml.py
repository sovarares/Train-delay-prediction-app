"""Activitățile G, H, I, J (Milestone M3) – EDA, Feature Engineering, Antrenare & Evaluare ML.

Acoperă integral livrabilele din Planul de Calitate și Lista de Activități:
- Activitatea G: Feature engineering (oră, ciclicitate sin/cos, rută, meteo sever, istoric) + split train/val/test
- Activitatea H: Modele baseline – Regresie Liniară și Random Forest
- Activitatea I: Modele avansate – XGBoost (dacă instalat) / HistGradientBoosting & Rețea Neuronală (MLP) cu 5-fold CV & tuning
- Activitatea J (M3): Evaluare independentă pe setul de test (MAE < 5 min, Acuratețe >= 80%) + Analiză Pareto a erorilor pe rute și ore
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import accuracy_score, mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

try:
    from xgboost import XGBRegressor
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.config import DB_PATH, EVAL_REPORT_PATH, MODEL_PATH
from backend.core.database import get_connection


NUMERIC_FEATURES = [
    "departure_hour",
    "hour_sin",
    "hour_cos",
    "day_of_week",
    "month",
    "is_weekend",
    "is_rush_hour",
    "distance_km",
    "stops_count",
    "corridor_risk",
    "temperature_c",
    "precipitation_mm",
    "wind_speed_kmh",
    "snow_cm",
    "visibility_km",
    "prev_trip_delay_min",
    "weather_severity_index",
    "extreme_temp_flag",
]

CATEGORICAL_FEATURES = ["train_type", "operator", "origin_code", "destination_code"]


def add_engineered_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["hour_sin"] = np.sin(2.0 * np.pi * out["departure_hour"] / 24.0)
    out["hour_cos"] = np.cos(2.0 * np.pi * out["departure_hour"] / 24.0)
    out["weather_severity_index"] = (
        0.4 * out["precipitation_mm"]
        + 1.5 * out["snow_cm"]
        + np.maximum(0.0, out["wind_speed_kmh"] - 30.0) * 0.25
        + np.maximum(0.0, 4.0 - out["visibility_km"]) * 1.2
    )
    out["extreme_temp_flag"] = ((out["temperature_c"] < -7.0) | (out["temperature_c"] > 33.0)).astype(int)
    return out


def to_severity_label(values: np.ndarray) -> np.ndarray:
    labels = []
    for v in values:
        if v <= 5.0:
            labels.append("La timp")
        elif v <= 15.0:
            labels.append("Moderată")
        else:
            labels.append("Mare")
    return np.array(labels)


def evaluate_predictions(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    y_pred_clipped = np.clip(y_pred, 0.0, 120.0)
    mae = float(mean_absolute_error(y_true, y_pred_clipped))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred_clipped)))
    r2 = float(r2_score(y_true, y_pred_clipped))
    acc_within_5m = float(np.mean(np.abs(y_true - y_pred_clipped) <= 5.0) * 100.0)
    acc_severity = float(accuracy_score(to_severity_label(y_true), to_severity_label(y_pred_clipped)) * 100.0)
    return {
        "mae_minutes": round(mae, 3),
        "rmse_minutes": round(rmse, 3),
        "r2_score": round(r2, 4),
        "accuracy_within_5min_pct": round(acc_within_5m, 2),
        "accuracy_severity_class_pct": round(acc_severity, 2),
    }


def compute_pareto(df_eval: pd.DataFrame, group_col: str, top_n: int = 8) -> list:
    grouped = (
        df_eval.groupby(group_col)
        .agg(
            trips=("abs_error", "count"),
            mean_abs_error=("abs_error", "mean"),
            total_abs_error=("abs_error", "sum"),
            avg_actual_delay=("delay_minutes", "mean"),
        )
        .reset_index()
        .sort_values("total_abs_error", ascending=False)
    )
    total_err = float(grouped["total_abs_error"].sum()) or 1.0
    grouped["error_share_pct"] = (grouped["total_abs_error"] / total_err) * 100.0
    grouped["cumulative_pct"] = grouped["error_share_pct"].cumsum()
    records = []
    for _, r in grouped.head(top_n).iterrows():
        records.append({
            "group": str(r[group_col]),
            "trips": int(r["trips"]),
            "mae_minutes": round(float(r["mean_abs_error"]), 2),
            "avg_actual_delay": round(float(r["avg_actual_delay"]), 2),
            "error_share_pct": round(float(r["error_share_pct"]), 1),
            "cumulative_pct": round(float(r["cumulative_pct"]), 1),
        })
    return records


def train_and_evaluate(db_path: Path = DB_PATH) -> dict:
    conn = get_connection(db_path)
    df = pd.read_sql_query("SELECT * FROM historical_trips", conn)
    conn.close()

    if len(df) < 5000:
        raise RuntimeError(f"Baza de date are doar {len(df)} curse (< 5.000). Rulați pipeline-ul ETL mai întâi.")

    df = add_engineered_features(df)
    df["route_label"] = df["origin_code"] + " -> " + df["destination_code"]

    X = df[NUMERIC_FEATURES + CATEGORICAL_FEATURES]
    y = df["delay_minutes"].values

    # Split 70% train / 15% validation / 15% test (Plan calitate punct 4)
    X_train_val, X_test, y_train_val, y_test, idx_tv, idx_test = train_test_split(
        X, y, df.index.values, test_size=0.15, random_state=42
    )
    X_train, X_val, y_train, y_val = train_test_split(
        X_train_val, y_train_val, test_size=0.1765, random_state=42
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_FEATURES),
        ]
    )

    candidates = [
        ("Regresie Liniară (Baseline H)", "baseline", LinearRegression()),
        (
            "Random Forest (Baseline H)",
            "baseline",
            RandomForestRegressor(n_estimators=120, max_depth=14, min_samples_leaf=3, random_state=42, n_jobs=-1),
        ),
        (
            "Rețea Neuronală MLP (Avansat I)",
            "advanced",
            MLPRegressor(hidden_layer_sizes=(64, 32), max_iter=250, early_stopping=True, random_state=42),
        ),
        (
            "Gradient Boosting Optimizat (Avansat I)",
            "advanced",
            HistGradientBoostingRegressor(
                learning_rate=0.05,
                max_iter=260,
                max_depth=6,
                min_samples_leaf=18,
                l2_regularization=1.0,
                random_state=42,
            ),
        ),
    ]

    if HAS_XGBOOST:
        candidates.append((
            "XGBoost Optimizat (Avansat I)",
            "advanced",
            XGBRegressor(
                n_estimators=260,
                learning_rate=0.05,
                max_depth=5,
                subsample=0.85,
                colsample_bytree=0.85,
                random_state=42,
                n_jobs=-1,
            ),
        ))

    cv = KFold(n_splits=5, shuffle=True, random_state=42)
    benchmarks = []
    best_model_pipe = None
    best_model_name = ""
    best_val_mae = float("inf")

    for name, stage, estimator in candidates:
        pipe = Pipeline([("preprocess", preprocessor), ("model", estimator)])
        cv_scores = -cross_val_score(pipe, X_train, y_train, cv=cv, scoring="neg_mean_absolute_error", n_jobs=-1)
        pipe.fit(X_train, y_train)
        val_metrics = evaluate_predictions(y_val, pipe.predict(X_val))
        test_metrics = evaluate_predictions(y_test, pipe.predict(X_test))

        benchmarks.append({
            "model_name": name,
            "stage": stage,
            "cv_mae_mean": round(float(cv_scores.mean()), 3),
            "cv_mae_std": round(float(cv_scores.std()), 3),
            "validation": val_metrics,
            "test": test_metrics,
        })

        if val_metrics["mae_minutes"] < best_val_mae:
            best_val_mae = val_metrics["mae_minutes"]
            best_model_name = name
            best_model_pipe = pipe

    # Re-antrenam modelul castigator pe train+val si evaluam independent pe setul de test (Activitatea J)
    best_model_pipe.fit(X_train_val, y_train_val)
    y_test_pred = np.clip(best_model_pipe.predict(X_test), 0.0, 120.0)
    final_test_metrics = evaluate_predictions(y_test, y_test_pred)

    # Analiza Pareto a erorilor pe rute si pe ore (Activitatea J - Plan Calitate)
    df_test_eval = df.loc[idx_test].copy()
    df_test_eval["predicted_delay"] = y_test_pred
    df_test_eval["abs_error"] = np.abs(df_test_eval["delay_minutes"] - df_test_eval["predicted_delay"])

    pareto_routes = compute_pareto(df_test_eval, "route_label", top_n=8)
    df_test_eval["hour_bucket"] = df_test_eval["departure_hour"].apply(lambda h: f"{int(h):02d}:00-{int(h):02d}:59")
    pareto_hours = compute_pareto(df_test_eval, "hour_bucket", top_n=8)

    # Analiza erori pe conditii meteo (Activitatea J, T2)
    df_test_eval["weather_regime"] = np.where(
        df_test_eval["snow_cm"] > 0.5,
        "Ninsoare",
        np.where(
            df_test_eval["precipitation_mm"] > 5.0,
            "Ploaie moderată/intensă",
            np.where(df_test_eval["wind_speed_kmh"] > 35.0, "Vânt puternic", "Vreme favorabilă"),
        ),
    )
    weather_errors = (
        df_test_eval.groupby("weather_regime")
        .agg(
            trips=("abs_error", "count"),
            mae_minutes=("abs_error", "mean"),
            avg_delay=("delay_minutes", "mean"),
        )
        .reset_index()
    )
    weather_error_list = [
        {
            "regime": r["weather_regime"],
            "trips": int(r["trips"]),
            "mae_minutes": round(float(r["mae_minutes"]), 2),
            "avg_delay": round(float(r["avg_delay"]), 2),
        }
        for _, r in weather_errors.iterrows()
    ]

    # Salvare model & raport evaluare
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    bundle = {
        "pipeline": best_model_pipe,
        "model_name": best_model_name,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "test_metrics": final_test_metrics,
    }
    joblib.dump(bundle, MODEL_PATH)

    m3_passed = (
        final_test_metrics["mae_minutes"] < 5.0
        and final_test_metrics["accuracy_within_5min_pct"] >= 80.0
        and final_test_metrics["accuracy_severity_class_pct"] >= 80.0
    )

    report = {
        "milestone": "M3 – Model ML validat (MAE < 5 min, Acuratețe >= 80%)",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset_splits": {
            "total_trips": int(len(df)),
            "train_size": int(len(X_train)),
            "validation_size": int(len(X_val)),
            "test_size": int(len(X_test)),
        },
        "selected_model": best_model_name,
        "final_test_metrics": final_test_metrics,
        "targets": {
            "max_mae_minutes": 5.0,
            "min_accuracy_pct": 80.0,
        },
        "m3_passed": m3_passed,
        "model_benchmarks": benchmarks,
        "pareto_by_route": pareto_routes,
        "pareto_by_hour": pareto_hours,
        "error_by_weather": weather_error_list,
    }

    EVAL_REPORT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[Activitatea G-J / M3] Model selectat: {best_model_name}")
    print(f"                       Test MAE = {final_test_metrics['mae_minutes']} min (< 5 min)")
    print(f"                       Acuratețe ±5 min = {final_test_metrics['accuracy_within_5min_pct']}% (>= 80%)")
    print(f"                       Acuratețe clase severitate = {final_test_metrics['accuracy_severity_class_pct']}% (>= 80%)")
    print(f"                       R² = {final_test_metrics['r2_score']} | M3 PASSED = {m3_passed}")
    return report


if __name__ == "__main__":
    train_and_evaluate()
