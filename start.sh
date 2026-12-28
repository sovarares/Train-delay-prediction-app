#!/usr/bin/env bash
set -e
echo "============================================================"
echo "  Predicția Întârzierii Trenurilor - Pornire Rapidă"
echo "============================================================"
if [ ! -d ".venv" ]; then
    echo "[1/3] Creez mediul virtual Python..."
    python3 -m venv .venv
fi
source .venv/bin/activate
echo "[2/3] Instalez dependențele..."
pip install -q -r requirements.txt
echo "[3/3] Pornesc platforma pe http://localhost:8000 ..."
python run.py
