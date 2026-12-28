# Predicția Întârzierii Trenurilor

Aplicație web cu backend API REST și modele de Machine Learning pentru estimarea întârzierilor feroviare din România, pe baza datelor istorice și a condițiilor meteo.

## 1. Descriere pe scurt

Aplicația se adresează a două categorii principale de utilizatori:

- **Pasageri și turiști:** căutarea trenurilor după rută, gară sau operator, estimarea duratei întârzierii împreună cu intervalul estimat (±MAE) și factorii explicabili, configurarea alertelor automate (inclusiv simularea scenariilor meteo severe) și interogarea printr-un asistent conversațional conectat la modelul ML.
- **Operatori feroviari și analiști:** monitorizarea fluxului estimat de călători și a indicelui de congestie pe peroane, clasamentul rutelor cu întârzieri frecvente, profilul orar, comparația pe operatori, evaluarea comparativă a modelelor ML și analiza Pareto a erorilor pe rute și intervale orare.

> **Notă academică:** Proiect studențesc realizat în cadrul UNSTPB. Estimările sunt generate de un model de Machine Learning pe baza datelor publice și meteo și **nu** reprezintă date oficiale CFR Călători sau ARF. Formularul de feedback integrat este 100% anonim (conform GDPR).

## 2. Arhitectură și tehnologii

- **Backend API:** FastAPI + Uvicorn (cu documentație OpenAPI / Swagger la `/docs` și server fallback pe biblioteca standard Python).
- **Bază de date:** SQLite (`data/rail_delay.db`) pentru gări, trenuri, curse istorice, cache meteo, jurnal apeluri externe, alerte și feedback anonim.
- **Pipeline de date și Machine Learning:** Python, Pandas, NumPy, Scikit-Learn și XGBoost (Regresie Liniară, Random Forest, MLP, XGBoost cu validare încrucișată 5-fold și analiză Pareto).
- **Frontend:** HTML5, CSS3 responsive și JavaScript vanilla, cu grafice și iconițe SVG inline fără dependențe externe.
- **Surse publice externe:** Open-Meteo Forecast API (cu backup automat pe wttr.in) pentru meteo live pe coordonatele GPS ale gărilor și portalul `data.gov.ro` (CKAN API) pentru seturi de date feroviare, cu strat adapter rezilient (retry, timeout guard, validare JSON și cache local SQLite).
- **Containerizare:** Dockerfile și `docker-compose.yml`.

### Transparența surselor de date (real / live vs. modelat / sintetic)

Pentru corectitudine și transparență academică, proiectul delimitează explicit sursele reale de datele modelate:

- **Date reale / live:**
  - Meteo curent live preluat din **Open-Meteo Forecast API** (cu backup automat pe **`wttr.in`**) pe baza coordonatelor GPS reale ale celor **20 de gări** din România (`backend/core/romania_rail_data.py`);
  - Interogarea live de metadate feroviare pe portalul **`data.gov.ro`** (CKAN API);
  - Observații zilnice istorice preluate din **Open-Meteo Archive API** în `data/raw_trips.csv` (`data_source = open_meteo_archive+regional_model` pentru toate cele **5.810** înregistrări brute), combinate cu ajustări regionale.
- **Date modelate / sintetice:**
  - Istoricul de întârzieri `delay_minutes` (calibrat parametric în `pipeline/01_extract_data.py`, în lipsa unui API public oficial CFR Călători cu istoric de întârzieri);
  - Catalogul reprezentativ de **36 de trenuri** (rute, orare, opriri, factor de risc pe coridor);
  - Traficul zilnic estimat de călători pe gări (`daily_passengers`, utilizat pentru indicele de congestie operațională);
  - Variațiile regionale și episoadele meteo extreme suprapuse peste seria Open-Meteo Archive (iar în absența conectivității la generare, profilul meteo climatic sezonier de rezervă `regional_climatic_ro_model`).

## 3. Instalare și pornire rapidă

### Prerechizite

- Python **3.10+** (recomandat 3.11–3.13) și `pip`, sau
- **Docker** + **Docker Compose**.

> Dacă baza de date SQLite (`data/rail_delay.db`) sau modelul antrenat (`models/best_model.joblib`) lipsesc la prima rulare, `python run.py` rulează automat etapele necesare din `pipeline/` înainte de a porni serverul.

### Windows (PowerShell)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py
```

### Windows (Command Prompt / CMD)

```cmd
python -m venv .venv
.venv\Scripts\activate.bat
pip install -r requirements.txt
python run.py
```

### Linux / macOS

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python run.py
```

Alternativ pe Linux/macOS se poate rula direct scriptul `./start.sh`.

După pornire, aplicația este disponibilă la:

- **Interfața web:** `http://localhost:8000`
- **Documentația OpenAPI (Swagger UI):** `http://localhost:8000/docs`

### Varianta Docker

```bash
docker compose up --build
```

Aplicația va fi expusă pe `http://localhost:8000` (cu volume persistente pentru `data/` și `models/`).

## 4. Re-rularea pipeline-ului de date și antrenare ML

Pentru a regenera setul brut de date, baza de date curată și modelul antrenat, rulați în ordine cele trei scripturi:

```bash
python pipeline/01_extract_data.py
python pipeline/02_etl_clean_load.py
python pipeline/03_train_evaluate_ml.py
```

Ce produce fiecare etapă:

1. `pipeline/01_extract_data.py` – generează/colectează setul brut (`data/raw_trips.csv`, **5.810** înregistrări cu `data_source = open_meteo_archive+regional_model`, parametri meteo și anomalii controlate pentru validarea ETL).
2. `pipeline/02_etl_clean_load.py` – elimină duplicatele (**140**) și outlierii (**35**), impută valorile lipsă (**92** imputate, **0** rămase), încarcă cele **5.635** curse curate în `data/rail_delay.db` și salvează raportul de audit în `data/etl_audit_report.json`.
3. `pipeline/03_train_evaluate_ml.py` – calculează trăsăturile derivate, compară 4 modele (Regresie Liniară, Random Forest, MLP, XGBoost) cu 5-fold CV și split train/validation/test (`3.943 / 846 / 846`), salvează cel mai bun model (**MLP**) în `models/best_model.joblib` și exportă metricile finale (**Test MAE = 2,443 min**, **R² = 0,8938**, **Acuratețe ±5m = 89,83%**, **Acuratețe clase = 84,04%**) + analiza Pareto în `models/evaluation_report.json`.

## 5. Rularea celor 5 teste automate de integrare

Testele pornesc un server HTTP local pe un port liber și rulează pe o copie temporară a bazei de date SQLite, fără a modifica datele aplicației.

Cu `pytest`:

```bash
pytest -v tests/test_integration_5.py
```

Cu `unittest` (biblioteca standard Python):

```bash
python -m unittest -v tests/test_integration_5.py
```

Ce validează cele 5 teste:

1. `test_1_database_integrity_and_trains_api` – verifică volumul bazei de date (>= 5.000 curse curate), API-ul de gări/trenuri și contractul `/openapi.json`.
2. `test_2_external_apis_resilience_and_fallback` – validează integrarea celor >= 2 surse publice deschise și comutarea pe cache local SQLite la simularea unui timeout.
3. `test_3_ml_prediction_api_and_model_metrics` – verifică țintele ML (Test MAE < 5 min, acuratețe >= 80% atât în toleranța ±5 min cât și pe clase), analiza Pareto pe rute/ore și creșterea întârzierii estimate în scenariul de viscol.
4. `test_4_alerts_subscription_and_trigger_flow` – testează fluxul complet de abonare la alerte, declanșare automată pe scenariu meteo sever, listare notificări, marcare ca citite și ștergere abonament.
5. `test_5_chatbot_gdpr_feedback_and_frontend_assets` – verifică răspunsurile chatbot-ului pe tren/rută, salvarea feedback-ului anonim GDPR (rating mediu >= 4.0/5) și servirea resurselor frontend.

## 6. Structura proiectului

```text
Train-delay-prediction-app/
├── backend/
│   ├── api_fastapi.py             # Rute FastAPI și specificație OpenAPI (/docs)
│   ├── config.py                  # Configurări aplicație, căi fișiere și metadate
│   ├── server_stdlib.py           # Server HTTP fallback (biblioteca standard Python)
│   └── core/
│       ├── alerts_service.py      # Abonamente alerte, evaluare și scenarii meteo
│       ├── analytics_service.py   # Analiză operatori, congestie gări și feedback GDPR
│       ├── chatbot_service.py     # Asistent conversațional local conectat la ML
│       ├── database.py            # Schema SQLite și interogări de bază
│       ├── external_apis.py       # Adapter Open-Meteo, wttr.in și data.gov.ro
│       ├── ml_service.py          # Inferență ML și factori explicabili
│       └── romania_rail_data.py   # Catalog gări (GPS) și trenuri din România
├── data/
│   ├── raw_trips.csv              # Set brut generat de etapa 01
│   ├── etl_audit_report.json      # Raport audit curățare ETL
│   └── rail_delay.db              # Bază de date SQLite (generată local, exclusă din Git)
├── frontend/
│   ├── index.html                 # Interfața web principală (SPA)
│   ├── styles.css                 # Stiluri responsive
│   ├── app.js                     # Logică client pentru toate secțiunile
│   ├── charts.js                  # Grafice SVG (comparație ML, Pareto, profil orar)
│   └── chatbot.js                 # Widget conversațional
├── models/
│   ├── best_model.joblib          # Modelul ML selectat (MLP)
│   └── evaluation_report.json     # Metrici comparative și analiză Pareto
├── pipeline/
│   ├── 01_extract_data.py         # Colectare / generare set istoric + meteo
│   ├── 02_etl_clean_load.py       # Curățare, validare și încărcare în SQLite
│   └── 03_train_evaluate_ml.py    # Feature engineering, antrenare și evaluare ML
├── tests/
│   └── test_integration_5.py      # Suita celor 5 teste automate de integrare
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── run.py
└── start.sh
```

## 7. Acoperirea cerințelor proiectului

| Obiectiv / Milestone | Activități | Cerință | Rezultat în implementare |
| :--- | :--- | :--- | :--- |
| **M1 – Bază de date** | D, E, F | >= 5.000 curse curate (fără duplicate, NaN sau outlieri) + meteo | `data/rail_delay.db`: **5.635 curse curate**, 0 valori lipsă, distribuție realistă pe vreme normală (50,4% La timp, 32,0% Moderată, 17,7% Mare) |
| **M2 – Integrare date live** | K, L | >= 2 API-uri publice, contract OpenAPI, retry și cache local | `Open-Meteo` (backup `wttr.in`) + `data.gov.ro` CKAN în `backend/core/external_apis.py`, documentație Swagger la `/docs` |
| **M3 – Model ML validat** | G, H, I, J | Test MAE < 5 min, acuratețe >= 80%, modele baseline + avansate, Pareto | **MLP** selectat dintre Regresie Liniară, Random Forest, MLP și XGBoost (5-fold CV): **Test MAE = 2,443 min**, **R² = 0,8938**, **Acc ±5 min = 89,83%**, **Acc clase = 84,04%**, Pareto pe rute și ore |
| **M4 – Aplicație completă** | M, N, O, P, Q | Web responsive (pasageri + operatori), alerte, chatbot, Docker | `frontend/` (Pasageri, Analiză & Operatori, Alerte, Surse de Date, Feedback), chatbot local conectat la ML, `Dockerfile` și `docker-compose.yml` |
| **M5 – Validare și feedback** | R, S, T, U | 5 teste automate de integrare + chestionar anonim GDPR (>= 4/5) | `tests/test_integration_5.py` (**5/5 PASS** cu `pytest` și `unittest`) + formular anonim GDPR (medie >= 4,0/5, fără date personale) |

### Echipa de proiect

- **RU1 – Șova Ioan-Rareș:** Manager de proiect & Dezvoltator Backend / DevOps (A, K, L, O, Q, U)
- **RU2 – Cosmulete Ion-Cosmin:** Inginer Date & Machine Learning (C, E, G, H, I)
- **RU3 – Babencu Cristian:** Dezvoltator Frontend & UI/UX (M, N, P, T)
- **RU4 – Constantin Calin:** Analist de sistem, Arhitect Bază de Date & Inginer QA (B, D, F, J, R, S)
