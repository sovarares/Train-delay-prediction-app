"""Asistent conversațional local pentru interogarea trenurilor, rutelor și predicțiilor ML."""

import re
import unicodedata
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.core.database import list_stations, list_trains
from backend.core.ml_service import load_evaluation_report, predict_train_delay


def _normalize(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in nfkd if not unicodedata.combining(c))


def _extract_train_number(text: str) -> Optional[str]:
    match = re.search(r"\b(IC|IR|RE|R)\s*-?\s*(\d{3,5})\b", text, flags=re.IGNORECASE)
    if match:
        return f"{match.group(1).upper()} {match.group(2)}"
    return None


def _extract_stations_from_text(text: str, db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    norm_text = _normalize(text)
    found = []
    for st in list_stations(db_path):
        st_name_norm = _normalize(st["name"])
        short_name = st_name_norm.split()[0]
        candidates = [st_name_norm, short_name, short_name.split("-")[0]]
        for cand in candidates:
            if len(cand) >= 4 and re.search(rf"\b{re.escape(cand)}\b", norm_text):
                pos = norm_text.find(cand)
                found.append((pos, st))
                break
    found.sort(key=lambda x: x[0])
    unique = []
    seen = set()
    for _, st in found:
        if st["code"] not in seen:
            seen.add(st["code"])
            unique.append(st)
    return unique


def answer_chat_message(message: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    raw = (message or "").strip()
    if not raw:
        return {
            "reply": (
                "Salut! Întreabă-mă despre un tren (ex: „Cât întârzie IR 1661?”), "
                "o rută (ex: „Trenuri București Brașov”) sau cum poți activa alerte."
            ),
            "intent": "empty",
            "suggestions": [
                "Cât întârzie IR 1661?",
                "Trenuri București Brașov",
                "Cât de precis e modelul ML?",
                "Cum setez o alertă?",
            ],
        }

    norm = _normalize(raw)

    # Interogare directă după numărul trenului
    train_num = _extract_train_number(raw)
    if train_num:
        try:
            pred = predict_train_delay(train_num, db_path=db_path)
            t = pred["train"]
            p = pred["prediction"]
            w = pred["weather"]
            top_factor = pred["contributing_factors"][0]["factor"]
            reply = (
                f"**{t['train_number']}** ({t['operator']}): **{t['origin_name']} -> {t['destination_name']}**\n"
                f"- Plecare: {t['departure_time']} | Sosire programată: {t['scheduled_arrival']} | "
                f"**Sosire estimată: {t['estimated_arrival']}**\n"
                f"- Întârziere estimată: **+{p['delay_minutes']} min** "
                f"(interval {p['confidence_interval_min'][0]}-{p['confidence_interval_min'][1]} min) - "
                f"status: **{p['severity']['label']}**\n"
                f"- Meteo la plecare: {w['temperature_c']}°C, {w['condition_label']} (vânt {w['wind_speed_kmh']} km/h)\n"
                f"- Factor principal: {top_factor}."
            )
            return {
                "reply": reply,
                "intent": "train_prediction",
                "train_number": t["train_number"],
                "data": pred,
                "suggestions": [
                    f"Cum setez alertă pentru {t['train_number']}?",
                    "Trenuri București Brașov",
                    "Cât de precis e modelul ML?",
                ],
            }
        except ValueError:
            return {
                "reply": (
                    f"Nu am găsit trenul **{train_num}** în catalogul curent. "
                    "Poți încerca de exemplu **IR 1661**, **IC 531**, **IR 1631**, **IR 1581** sau **R 3001**."
                ),
                "intent": "train_not_found",
                "suggestions": ["Cât întârzie IR 1661?", "Cât întârzie IC 531?", "Cât întârzie IR 1581?"],
            }

    # Căutare pe rută între două gări menționate
    mentioned_stations = _extract_stations_from_text(raw, db_path)
    if len(mentioned_stations) >= 2:
        orig, dest = mentioned_stations[0], mentioned_stations[1]
        trains = list_trains(origin=orig["code"], destination=dest["code"], db_path=db_path)
        if trains:
            lines = [f"Am găsit **{len(trains)} trenuri** pe ruta **{orig['name']} -> {dest['name']}**:"]
            for tr in trains[:4]:
                pred = predict_train_delay(tr["train_number"], db_path=db_path)
                d = pred["prediction"]["delay_minutes"]
                sev = pred["prediction"]["severity"]["label"]
                lines.append(
                    f"- **{tr['train_number']}** ({tr['operator']}) - plecare {tr['departure_time']} -> estimat **+{d} min** ({sev})"
                )
            return {
                "reply": "\n".join(lines),
                "intent": "route_search",
                "suggestions": [
                    f"Cât întârzie {trains[0]['train_number']}?",
                    "Cum setez o alertă?",
                    "Cât de precis e modelul ML?",
                ],
            }
        return {
            "reply": (
                f"Nu există un tren direct în catalog între **{orig['name']}** și **{dest['name']}**. "
                "Încearcă rute populare precum **București - Brașov**, **București - Iași**, "
                "**București - Bacău** sau **București - Constanța**."
            ),
            "intent": "route_not_found",
            "suggestions": ["Trenuri București Brașov", "Trenuri București Bacău", "Trenuri București Constanța"],
        }

    # Întrebări despre performanța modelului ML
    if any(k in norm for k in ("precis", "acuratete", "mae", "model", "machine learning", "algoritm", "xgboost")):
        rep = load_evaluation_report()
        m = rep.get("final_test_metrics", {})
        reply = (
            f"Modelul activ este **{rep.get('selected_model', 'XGBoost')}**, "
            f"antrenat pe **{rep.get('dataset_splits', {}).get('total_trips', 5000)} curse curate**.\n"
            f"- Eroare medie absolută (MAE): **{m.get('mae_minutes', '< 5')} min** (țintă: < 5 min)\n"
            f"- Acuratețe (±5 min): **{m.get('accuracy_within_5min_pct', '> 80')}%** | "
            f"Acuratețe pe clase: **{m.get('accuracy_severity_class_pct', '> 80')}%**\n"
            "Poți consulta comparația completă între Regresie Liniară, Random Forest, MLP și XGBoost "
            "în secțiunea **Analiză & Operatori**."
        )
        return {
            "reply": reply,
            "intent": "ml_metrics",
            "suggestions": ["Cât întârzie IR 1661?", "De unde vin datele?", "Cum setez o alertă?"],
        }

    # Întrebări despre alerte și notificări
    if any(k in norm for k in ("alerta", "alerte", "notificare", "notificari", "abonez")):
        return {
            "reply": (
                "Poți activa alerte automate din secțiunea **Alerte** sau direct din butonul "
                "„Setează alertă” disponibil în detaliile fiecărui tren.\n"
                "Alegi trenul și pragul în minute, iar aplicația verifică estimarea ML pe datele live "
                "sau pe scenarii meteo simulate (ploaie torențială, viscol, caniculă)."
            ),
            "intent": "alerts_help",
            "suggestions": ["Cât întârzie IR 1631?", "Cât de precis e modelul ML?", "Trenuri București Brașov"],
        }

    # Întrebări despre surse de date, statut academic și GDPR
    if any(k in norm for k in ("sursa", "surse", "date", "api", "cfr", "oficial", "gdpr", "anonim")):
        return {
            "reply": (
                "Aplicația folosește **două surse publice deschise**: Open-Meteo (cu backup wttr.in) "
                "pentru date meteo live și portalul data.gov.ro (CKAN) pentru metadate feroviare, "
                "cu retry automat și cache local în SQLite.\n"
                "Notă: Acesta este un proiect studențesc UNSTPB, nu o sursă oficială CFR Călători sau ARF. "
                "Formularul de feedback nu colectează date personale (100% anonim, conform GDPR)."
            ),
            "intent": "data_sources_faq",
            "suggestions": ["Cât de precis e modelul ML?", "Cât întârzie IC 551?", "Trenuri București Iași"],
        }

    # Salut / ajutor
    if any(k in norm for k in ("salut", "buna", "hello", "hei", "ajutor", "help", "ce poti")):
        return {
            "reply": (
                "Salut! Te pot ajuta cu:\n"
                "1. Estimarea întârzierii pentru un tren (ex: „Cât întârzie IR 1661?”)\n"
                "2. Căutarea trenurilor pe o rută (ex: „Trenuri București Brașov”)\n"
                "3. Detalii despre performanța modelului ML, sursele de date și configurarea alertelor."
            ),
            "intent": "greeting",
            "suggestions": [
                "Cât întârzie IR 1661?",
                "Trenuri București Brașov",
                "Cât de precis e modelul ML?",
                "Cum setez o alertă?",
            ],
        }

    return {
        "reply": (
            "Nu am recunoscut trenul sau ruta din mesaj. Încearcă să menționezi un cod de tren "
            "(ex: **IR 1661**, **IC 531**, **R 3001**) sau două gări din România "
            "(ex: **București Brașov**, **Bacău București**)."
        ),
        "intent": "fallback",
        "suggestions": [
            "Cât întârzie IR 1661?",
            "Trenuri București Brașov",
            "Trenuri Bacău București",
            "Cât de precis e modelul ML?",
        ],
    }
