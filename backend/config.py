import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"
FRONTEND_DIR = BASE_DIR / "frontend"

DATA_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)


def _load_dotenv() -> None:
    env_path = BASE_DIR / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


_load_dotenv()

DB_PATH = Path(os.getenv("DB_PATH", str(DATA_DIR / "rail_delay.db")))
RAW_DATA_PATH = DATA_DIR / "raw_trips.csv"
ETL_AUDIT_PATH = DATA_DIR / "etl_audit_report.json"
MODEL_PATH = MODELS_DIR / "best_model.joblib"
EVAL_REPORT_PATH = MODELS_DIR / "evaluation_report.json"

APP_HOST = os.getenv("APP_HOST", "0.0.0.0")
APP_PORT = int(os.getenv("APP_PORT", "8000"))
EXTERNAL_API_TIMEOUT = float(os.getenv("EXTERNAL_API_TIMEOUT", "4.0"))
EXTERNAL_API_RETRIES = int(os.getenv("EXTERNAL_API_RETRIES", "2"))
WEATHER_CACHE_TTL_SECONDS = int(os.getenv("WEATHER_CACHE_TTL_SECONDS", "1800"))
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

PROJECT_METADATA = {
    "name": "Predicția întârzierii trenurilor",
    "version": "1.0.0",
    "disclaimer": (
        "Proiect studențesc academic (UNSTPB) – estimările sunt generate de un model "
        "de Machine Learning pe baza datelor publice și meteo, nu reprezintă date oficiale CFR Călători sau ARF."
    ),
    "team": [
        {"id": "RU1", "name": "Șova Ioan-Rareș", "role": "Manager de proiect & Dezvoltator Backend / DevOps"},
        {"id": "RU2", "name": "Cosmulete Ion-Cosmin", "role": "Inginer Date & Machine Learning"},
        {"id": "RU3", "name": "Babencu Cristian", "role": "Dezvoltator Frontend & UI/UX"},
        {"id": "RU4", "name": "Constantin Calin", "role": "Analist de sistem, Arhitect BD & Inginer QA"},
    ],
    "targets": {
        "min_clean_trips": 5000,
        "max_mae_minutes": 5.0,
        "min_accuracy_pct": 80.0,
        "min_public_apis": 2,
        "automated_integration_tests": 5,
        "min_user_rating": 4.0,
    },
}
