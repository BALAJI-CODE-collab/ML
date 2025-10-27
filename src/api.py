from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd
import threading
import traceback


app = Flask(__name__)
CORS(app)


MODEL_DIR = Path(__file__).resolve().parent.parent / "models"
model_lock = threading.Lock()
_model = None
_scaler = None


def load_model():
    """Load model and scaler from disk into module-level variables."""
    global _model, _scaler
    with model_lock:
        model_path = MODEL_DIR / "model.pkl"
        scaler_path = MODEL_DIR / "scaler.pkl"
        if not model_path.exists() or not scaler_path.exists():
            raise FileNotFoundError(f"model or scaler not found in {MODEL_DIR}")
        _model = joblib.load(model_path)
        _scaler = joblib.load(scaler_path)


def model_loaded():
    return _model is not None and _scaler is not None


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model_loaded": model_loaded()})


def _validate_and_prepare(df):
    expected = ["age", "gender", "tremor", "tap_speed", "tap_variability", "jitter", "shimmer"]
    missing = [c for c in expected if c not in df.columns]
    if missing:
        return None, f"missing columns: {missing}"
    X = df[expected].values.astype(float)
    Xs = _scaler.transform(X)
    return Xs, None


@app.route("/predict", methods=["POST"])
def predict():
    try:
        if not model_loaded():
            return jsonify({"error": "model not loaded"}), 500

        data = request.get_json()
        if isinstance(data, dict):
            df = pd.DataFrame([data])
        else:
            df = pd.DataFrame(data)

        Xs, err = _validate_and_prepare(df)
        if err:
            return jsonify({"error": err}), 400

        probs = _model.predict_proba(Xs)[:, 1]
        preds = (_model.predict(Xs)).tolist()
        return jsonify({"probability": probs.tolist(), "prediction": preds})

    except Exception:
        traceback.print_exc()
        return jsonify({"error": "internal server error"}), 500


@app.route("/predict/game", methods=["POST"])
def predict_game():
    """Accept payloads from the web game and map them to model features.

    Supported payloads:
    - full feature dict with age, gender, tremor, tap_speed, tap_variability, jitter, shimmer
    - or game-style payload with taps and duration: { taps: int, duration: float }
    """
    try:
        if not model_loaded():
            return jsonify({"error": "model not loaded"}), 500

        data = request.get_json()
        # If data already contains model features, reuse
        if all(k in data for k in ["age", "gender", "tremor", "tap_speed", "tap_variability", "jitter", "shimmer"]):
            payload = {
                "age": float(data.get("age")),
                "gender": int(data.get("gender")),
                "tremor": float(data.get("tremor")),
                "tap_speed": float(data.get("tap_speed")),
                "tap_variability": float(data.get("tap_variability")),
                "jitter": float(data.get("jitter")),
                "shimmer": float(data.get("shimmer")),
            }
        else:
            # Try to derive from taps/duration
            taps = float(data.get("taps", 0))
            duration = float(data.get("duration", data.get("seconds", 10) or 10))
            tap_speed = taps / max(0.1, duration)
            # simple heuristic for variability
            tap_variability = float(data.get("tap_variability", max(0.1, 1.0 / max(0.1, tap_speed))))
            payload = {
                "age": float(data.get("age", 60)),
                "gender": int(data.get("gender", 1)),
                "tremor": float(data.get("tremor", 0.5)),
                "tap_speed": tap_speed,
                "tap_variability": tap_variability,
                "jitter": float(data.get("jitter", 0.5)),
                "shimmer": float(data.get("shimmer", 0.4)),
            }

        df = pd.DataFrame([payload])
        Xs, err = _validate_and_prepare(df)
        if err:
            return jsonify({"error": err}), 400

        probs = _model.predict_proba(Xs)[:, 1]
        preds = _model.predict(Xs).tolist()
        return jsonify({"probability": probs.tolist(), "prediction": preds, "used_payload": payload})

    except Exception:
        traceback.print_exc()
        return jsonify({"error": "internal server error"}), 500


@app.route("/reload_model", methods=["POST"])
def reload_model():
    try:
        load_model()
        return jsonify({"reloaded": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/game', methods=['GET'])
def serve_game():
    # Serve the web game index.html from the web/game folder if present
    web_root = Path(__file__).resolve().parent.parent / 'web' / 'game'
    index = web_root / 'index.html'
    if not index.exists():
        return abort(404)
    return send_from_directory(str(web_root), 'index.html')


@app.route('/', methods=['GET'])
def serve_root():
    # Serve the same game at root for convenience
    web_root = Path(__file__).resolve().parent.parent / 'web' / 'game'
    index = web_root / 'index.html'
    if not index.exists():
        return jsonify({"message": "Welcome to the Parkinson's detection API. Visit /game to open the demo."})
    return send_from_directory(str(web_root), 'index.html')


@app.route('/static/<path:filename>', methods=['GET'])
def serve_static(filename):
    web_root = Path(__file__).resolve().parent.parent / 'web' / 'game'
    file_path = web_root / filename
    if not file_path.exists():
        return abort(404)
    return send_from_directory(str(web_root), filename)


if __name__ == "__main__":
    try:
        try:
            load_model()
            print("Model loaded on startup")
        except Exception as e:
            print("Warning: model not loaded at startup:", e)

        app.run(host="0.0.0.0", port=5000, debug=True)
    except Exception:
        traceback.print_exc()
