import os
import json
import tempfile
import threading
import hmac

import torch

from flask import Flask, request, jsonify
from nemo.collections.nlp.models import QAModel

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(
    BASE_DIR,
    "model",
    "knowora_qa_finetuned.nemo"
)

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

torch.set_num_threads(
    int(os.getenv("TORCH_NUM_THREADS", "2"))
)

API_KEY = os.environ["ML_API_KEY"]

print("Loading KNOWORA model...", flush=True)
print("Device:", DEVICE, flush=True)

model = QAModel.restore_from(
    restore_path=MODEL_PATH,
    map_location=DEVICE
)

model.to(DEVICE)
model.eval()
model.freeze()

lock = threading.Lock()

print("Model loaded successfully", flush=True)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "service": "KNOWORA ML API",
        "status": "running"
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "running",
        "model": "KNOWORA NeMo QA",
        "device": str(DEVICE)
    })


@app.route("/predict", methods=["POST"])
def predict():

    supplied_key = request.headers.get(
        "X-API-Key", ""
    )

    if not hmac.compare_digest(supplied_key, API_KEY):
        return jsonify({
            "success": False,
            "error": "Unauthorized"
        }), 401

    temp_path = None

    try:
        data = request.get_json(silent=True) or {}

        question = str(
            data.get("question", "")
        ).strip()

        context = str(
            data.get("context", "")
        ).strip()

        if not question or not context:
            return jsonify({
                "success": False,
                "error": "Question and context are required"
            }), 400

        context = context[:100000]

        squad_data = {
            "version": "2.0",
            "data": [
                {
                    "title": "Knowora Document",
                    "paragraphs": [
                        {
                            "context": context,
                            "qas": [
                                {
                                    "id": "question_1",
                                    "question": question,
                                    "answers": [],
                                    "is_impossible": False
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        with tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".json",
            delete=False,
            encoding="utf-8"
        ) as temp_file:

            json.dump(
                squad_data,
                temp_file,
                ensure_ascii=False
            )

            temp_path = temp_file.name

        with lock:
            with torch.inference_mode():

                predictions, candidates = model.inference(
                    input_path=temp_path,
                    batch_size=1
                )

        prediction = predictions.get("question_1")

        if isinstance(prediction, (list, tuple)):
            answer = str(prediction[-1]).strip()
        else:
            answer = str(prediction or "").strip()

        confidence = 0.0

        for candidate in candidates.get("question_1", []):
            if candidate.get("text") == answer:
                confidence = float(
                    candidate.get("probability", 0.0)
                )
                break

        return jsonify({
            "success": True,
            "question": question,
            "answer": answer,
            "confidence": confidence
        })

    except Exception:

        app.logger.exception("Prediction failed")

        return jsonify({
            "success": False,
            "error": "Model inference failed"
        }), 500

    finally:

        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "7860")),
        debug=False
    )