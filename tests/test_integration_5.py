"""Activitatea R (Milestone M5) – Cele 5 teste automate de integrare end-to-end.

Rulează atât cu `pytest -v tests/test_integration_5.py`, cât și cu:
`python -m unittest -v tests/test_integration_5.py`

Folosește un server HTTP local real pe un port liber și o copie temporară a bazei de date
pentru a nu altera datele de producție.
"""

import shutil
import sys
import tempfile
import threading
import unittest
from pathlib import Path

import requests

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from backend.config import DB_PATH
from backend.server_stdlib import start_stdlib_server


class TestIntegrationPlatform5(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp_dir = Path(tempfile.mkdtemp(prefix="rail_test_"))
        cls.test_db = cls.tmp_dir / "rail_delay_test.db"
        shutil.copy2(DB_PATH, cls.test_db)

        cls.server = start_stdlib_server("127.0.0.1", 0, db_path=cls.test_db)
        cls.port = cls.server.server_address[1]
        cls.base_url = f"http://127.0.0.1:{cls.port}"
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        shutil.rmtree(cls.tmp_dir, ignore_errors=True)

    def test_1_database_integrity_and_trains_api(self) -> None:
        """Test 1/5 (M1 + K): Integritate BD >= 5.000 curse curate, API trenuri și contract OpenAPI."""
        health = requests.get(f"{self.base_url}/api/health", timeout=5)
        self.assertEqual(health.status_code, 200)
        h_json = health.json()
        self.assertEqual(h_json["status"], "ok")
        self.assertGreaterEqual(h_json["database_clean_trips"], 5000)

        stations = requests.get(f"{self.base_url}/api/stations", timeout=5).json()
        self.assertGreaterEqual(len(stations["stations"]), 15)

        trains = requests.get(f"{self.base_url}/api/trains?origin=BUC&destination=BV", timeout=5).json()
        self.assertGreaterEqual(trains["count"], 3)

        openapi = requests.get(f"{self.base_url}/openapi.json", timeout=5)
        self.assertEqual(openapi.status_code, 200)
        self.assertIn("/api/predict", openapi.json()["paths"])

    def test_2_external_apis_resilience_and_m2_validation(self) -> None:
        """Test 2/5 (M2 + R6): Validare >= 2 surse publice deschise și reziliență la simulare timeout."""
        res = requests.get(
            f"{self.base_url}/api/external/validate?station=BUC&simulate_timeout=true",
            timeout=10,
        )
        self.assertEqual(res.status_code, 200)
        payload = res.json()
        self.assertTrue(payload["m2_passed"])
        self.assertGreaterEqual(payload["sources_configured"], 2)
        self.assertGreaterEqual(payload["sources_schema_valid"], 2)
        self.assertTrue(payload["simulate_timeout_mode"])
        self.assertGreaterEqual(len(payload["recent_logs"]), 1)

    def test_3_ml_prediction_api_and_m3_metrics(self) -> None:
        """Test 3/5 (M3 + J): MAE < 5 min, Acuratețe >= 80%, Pareto erori și sensibilitate meteo la predicție."""
        analytics = requests.get(f"{self.base_url}/api/analytics/operator", timeout=5).json()
        ml = analytics["ml_evaluation"]
        self.assertTrue(ml["m3_passed"])
        self.assertLess(ml["final_test_metrics"]["mae_minutes"], 5.0)
        self.assertGreaterEqual(ml["final_test_metrics"]["accuracy_within_5min_pct"], 80.0)
        self.assertGreaterEqual(ml["final_test_metrics"]["accuracy_severity_class_pct"], 80.0)
        self.assertGreaterEqual(len(ml["pareto_by_route"]), 5)
        self.assertGreaterEqual(len(analytics["stations_flow"]), 5)

        normal_pred = requests.get(
            f"{self.base_url}/api/predict?train_number=IR%201661&scenario=normal",
            timeout=10,
        ).json()
        storm_pred = requests.get(
            f"{self.base_url}/api/predict?train_number=IR%201661&scenario=viscol_iarna",
            timeout=10,
        ).json()
        self.assertGreater(
            storm_pred["prediction"]["delay_minutes"],
            normal_pred["prediction"]["delay_minutes"],
            "Modelul ML trebuie să estimeze o întârziere mai mare pe viscol decât pe vreme normală.",
        )

    def test_4_alerts_subscription_and_trigger_flow(self) -> None:
        """Test 4/5 (Activitatea O): Abonare alertă, declanșare automată pe scenariu meteo și marcare citit."""
        create_res = requests.post(
            f"{self.base_url}/api/alerts/subscriptions",
            json={"train_number": "IR 1631", "threshold_minutes": 8},
            timeout=5,
        )
        self.assertEqual(create_res.status_code, 200)
        sub_id = create_res.json()["subscription"]["id"]

        eval_res = requests.post(
            f"{self.base_url}/api/alerts/evaluate",
            json={"scenario": "viscol_iarna"},
            timeout=10,
        )
        self.assertEqual(eval_res.status_code, 200)
        self.assertGreaterEqual(eval_res.json()["alerts_triggered"], 1)

        notifs = requests.get(f"{self.base_url}/api/alerts/notifications", timeout=5).json()
        self.assertGreaterEqual(notifs["unread_count"], 1)

        read_res = requests.post(f"{self.base_url}/api/alerts/notifications/read", json={}, timeout=5)
        self.assertEqual(read_res.status_code, 200)

        del_res = requests.delete(f"{self.base_url}/api/alerts/subscriptions/{sub_id}", timeout=5)
        self.assertEqual(del_res.status_code, 200)
        self.assertTrue(del_res.json()["deleted"])

    def test_5_chatbot_gdpr_feedback_and_frontend_assets(self) -> None:
        """Test 5/5 (Activitățile N, P, T): Chatbot conectat la ML, feedback anonim GDPR (>=4/5) și frontend web."""
        chat_train = requests.post(
            f"{self.base_url}/api/chat",
            json={"message": "Cât întârzie IR 1661?"},
            timeout=10,
        ).json()
        self.assertEqual(chat_train["intent"], "train_prediction")
        self.assertIn("IR 1661", chat_train["reply"])

        chat_route = requests.post(
            f"{self.base_url}/api/chat",
            json={"message": "Trenuri București Brașov"},
            timeout=10,
        ).json()
        self.assertEqual(chat_route["intent"], "route_search")

        fb_res = requests.post(
            f"{self.base_url}/api/feedback",
            json={
                "rating_overall": 5,
                "rating_accuracy": 5,
                "rating_usability": 5,
                "user_profile": "student",
                "comment": "Test automat integrare GDPR",
            },
            timeout=5,
        )
        self.assertEqual(fb_res.status_code, 200)
        fb_json = fb_res.json()
        self.assertTrue(fb_json["gdpr_anonymous"])
        self.assertGreaterEqual(fb_json["summary"]["avg_overall_rating"], 4.0)
        self.assertTrue(fb_json["summary"]["target_met"])

        for asset in ("/", "/static/styles.css", "/static/app.js", "/static/charts.js", "/static/chatbot.js"):
            r = requests.get(f"{self.base_url}{asset}", timeout=5)
            self.assertEqual(r.status_code, 200, f"Resursa frontend {asset} nu s-a încărcat.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
