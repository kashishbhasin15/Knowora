import os
import hmac

from flask import Flask, request, jsonify
from dotenv import load_dotenv

load_dotenv()

from inference import predict_answer

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024

API_KEY = os.getenv("ML_API_KEY", "")

if not API_KEY:
    raise RuntimeError(
        "ML_API_KEY is not configured"
    )


@app.get("/")
def home():

    return jsonify({
        "service": "Knowora ML Backend",
        "model": "BERT QA INT8 ONNX",
        "status": "running"
    })


@app.get("/health")
def health():

    return jsonify({
        "success": True,
        "status": "healthy",
        "model": "knowora_qa_int8",
        "device": "CPU"
    })


@app.post("/predict")
def predict():

    supplied_key = request.headers.get(
        "X-API-Key",
        ""
    )

    if not hmac.compare_digest(
        supplied_key.encode("utf-8"),
        API_KEY.encode("utf-8")
    ):

        return jsonify({
            "success": False,
            "message": "Unauthorized"
        }), 401

    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "Invalid request body"
        }), 400

    question = data.get("question", "")
    context = data.get("context", "")

    if (
        not isinstance(question, str)
        or not isinstance(context, str)
        or not question.strip()
        or not context.strip()
    ):

        return jsonify({
            "success": False,
            "message": "Question and context are required"
        }), 400

    if len(context) > 100000:

        return jsonify({
            "success": False,
            "message": "Document exceeds supported length"
        }), 400

    if len(question) > 2000:

        return jsonify({
            "success": False,
            "message": "Question is too long"
        }), 400

    try:

        result = predict_answer(
            question=question,
            context=context
        )

        return jsonify({
            "success": True,
            **result
        })

    except Exception:

        app.logger.exception("Prediction failed")

        return jsonify({
            "success": False,
            "message": "Model inference failed"
        }), 500


if __name__ == "__main__":

    port = int(os.getenv("PORT", "8000"))

    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )