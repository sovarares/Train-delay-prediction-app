"""Punct de pornire pentru aplicația Predicția Întârzierii Trenurilor.

Utilizare:
    python run.py
"""

import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))

from backend.config import APP_HOST, APP_PORT, DB_PATH, MODEL_PATH


def ensure_artifacts_ready() -> None:
    if not DB_PATH.exists() or DB_PATH.stat().st_size < 100_000:
        print("[Setup] Baza de date lipsește. Rulez colectarea și încărcarea ETL...")
        subprocess.run([sys.executable, str(BASE_DIR / "pipeline" / "01_extract_data.py")], check=True)
        subprocess.run([sys.executable, str(BASE_DIR / "pipeline" / "02_etl_clean_load.py")], check=True)
    if not MODEL_PATH.exists():
        print("[Setup] Modelul ML lipsește. Rulez antrenarea și evaluarea...")
        subprocess.run([sys.executable, str(BASE_DIR / "pipeline" / "03_train_evaluate_ml.py")], check=True)


def main() -> None:
    ensure_artifacts_ready()
    print(f"Predicția Întârzierii Trenurilor -> http://localhost:{APP_PORT}")
    print(f"Documentație OpenAPI (Swagger)  -> http://localhost:{APP_PORT}/docs")

    try:
        import fastapi  # noqa: F401
        import uvicorn

        uvicorn.run("backend.api_fastapi:app", host=APP_HOST, port=APP_PORT, reload=False)
    except ImportError:
        print("[Server] FastAPI/Uvicorn nu sunt instalate. Pornesc serverul HTTP nativ Python.")
        from backend.server_stdlib import start_stdlib_server

        srv = start_stdlib_server(APP_HOST, APP_PORT)
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            print("\nServer oprit.")


if __name__ == "__main__":
    main()
