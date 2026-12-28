# Predicția Întârzierii Trenurilor – Platformă Web & Machine Learning (România)

Prototip web complet, funcțional și testat end-to-end, construit în aliniere exactă cu documentele de planificare ale proiectului (**Business Model Canvas**, **Obiective SMART**, **Stakeholders**, **Lista de activități A–U**, **CPM/Gantt**, **Plan de Calitate**, **Plan de Risc** și **Plan de Comunicare**).

> **Notă academică (conform Planului de Comunicare):** Proiect studențesc realizat în cadrul UNSTPB – estimările sunt generate de un model de Machine Learning pe baza datelor publice și meteo, **nu** reprezintă date oficiale CFR Călători sau ARF.

## Echipa de proiect
* **RU1 – Șova Ioan-Rareș:** Manager de proiect & Dezvoltator Backend / DevOps (A, K, L, O, Q, U)
* **RU2 – Cosmulete Ion-Cosmin:** Inginer Date & Machine Learning (C, E, G, H, I)
* **RU3 – Babencu Cristian:** Dezvoltator Frontend & UI/UX (M, N, P, T)
* **RU4 – Constantin Calin:** Analist de sistem, Arhitect BD & Inginer QA (B, D, F, J, R, S)

---

## Pornire rapidă (fără configurare complicată)

Baza de date SQLite (`data/rail_delay.db` cu **5.386 curse curate**) și modelul ML antrenat (`models/best_model.joblib`) sunt deja incluse și gata de rulare.

### Varianta 1 – Windows (1 click)
Dublu-click pe **`start.bat`** (creează mediul virtual, instalează dependențele și deschide automat `http://localhost:8000`).

### Varianta 2 – Linie de comandă (Windows / Linux / macOS)
```bash
pip install -r requirements.txt
python run.py
```
Apoi deschide în browser:
* **Aplicația Web:** `http://localhost:8000`
* **Documentația OpenAPI / Swagger:** `http://localhost:8000/docs`

### Varianta 3 – Docker (Activitatea Q / Risc R9)
```bash
docker compose up --build
```

---

## Re-rularea pipeline-ului complet de Date & ML (pentru demonstrații live)
```bash
python pipeline/01_extract_data.py        # Activitatea E: colectare >5.500 curse brute + meteo
python pipeline/02_etl_clean_load.py      # Activitatea F (M1): curățare duplicate/outlieri/NaN -> BD >=5.000
python pipeline/03_train_evaluate_ml.py   # Activitățile G-J (M3): EDA, Baseline H, Avansat I, Evaluare & Pareto J
```

## Rularea celor 5 teste automate de integrare (Activitatea R / M5)
```bash
pytest -v tests/test_integration_5.py
# sau fără pytest instalat:
python -m unittest -v tests/test_integration_5.py
```

---

## Trasabilitate completă față de documentele proiectului

| Milestone / Activitate | Cerință din documente | Implementare în aplicație |
| :--- | :--- | :--- |
| **M1 (E, F)** | ≥ 5.000 curse feroviare curate + parametri meteo | `pipeline/01_extract_data.py`, `02_etl_clean_load.py`, `data/rail_delay.db` (**5.386 curse curate**), `data/etl_audit_report.json` |
| **M2 (K, L)** | ≥ 2 API-uri publice (mers trenuri + meteo), OpenAPI, retry/cache | `backend/core/external_apis.py` (**Open-Meteo** + backup **wttr.in** + **data.gov.ro CKAN**), tab *Flux Live API (M2)* + simulator timeout (R6) |
| **M3 (G, H, I, J)** | MAE < 5 min, Acuratețe ≥ 80%, Baseline + Avansat + Analiză Pareto | `pipeline/03_train_evaluate_ml.py` (Regresie Liniară, Random Forest, MLP, Gradient Boosting / XGBoost), **MAE = 1.80 min**, **Acc ±5m = 97.28%**, **Acc clase = 86.39%** |
| **M4 (M, N, O, P, Q)** | Web responsive, alerte automate, chatbot conversațional, Docker | `frontend/` (Pasageri + Dashboard Operatori/ML + Alerte + Chatbot widget RO), `backend/api_fastapi.py`, `Dockerfile`, `docker-compose.yml` |
| **M5 (R, T, U)** | 5 teste automate de integrare + chestionar anonim GDPR (≥ 4/5) | `tests/test_integration_5.py` (5/5 PASS) + tab *Feedback GDPR (T)* (rating anonim, fără stocare date personale) |
