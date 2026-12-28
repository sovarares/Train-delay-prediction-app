#!/usr/bin/env bash
set -euo pipefail

if [ ! -d ".venv" ]; then
    echo "Creez mediul virtual Python (.venv)..."
    python3 -m venv .venv
fi

source .venv/bin/activate
echo "Instalez dependentele din requirements.txt..."
pip install -q -r requirements.txt

echo "Pornesc aplicatia pe http://localhost:8000 ..."
python run.py
