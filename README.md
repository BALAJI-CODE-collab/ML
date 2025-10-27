AI-Based Early Detection of Parkinson's Disease

This prototype demonstrates a simple end-to-end pipeline:

- Synthetic data generator for motor and speech-like features
- Training script that fits a RandomForest model and saves it
- Flask API that loads the model and serves a /predict endpoint
- Simple browser-based game that collects interaction features and calls the API

This is an educational prototype — replace synthetic data with real clinical/biometric datasets before using clinically.

How to run (Windows PowerShell):

1. Create and activate a virtual environment:

```powershell
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

2. Train model:

```powershell
python src\train.py
```

3. Run API:

```powershell
python src\api.py
```

4. Open the web game: open `web/game/index.html` in your browser. The game will send synthetic feature payloads to the API for demo predictions.

Next steps: integrate real datasets (e.g., mPower, voice recordings), add authentication, improve model and UI, implement secure deployment.
