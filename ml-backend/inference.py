import os
import time
import threading
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer


BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "model"

MODEL_PATH = Path(
    os.getenv(
        "MODEL_PATH",
        str(MODEL_DIR / "knowora_qa_int8.onnx")
    )
)

TOKENIZER_PATH = (
    MODEL_DIR / "tokenizer" / "tokenizer.json"
)

MAX_SEQUENCE_LENGTH = 512
MAX_QUESTION_LENGTH = 64
MAX_ANSWER_LENGTH = 30
DOC_STRIDE = 128
NULL_THRESHOLD = 0.0

inference_lock = threading.Lock()

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"ONNX model not found: {MODEL_PATH}"
    )

if not TOKENIZER_PATH.exists():
    raise FileNotFoundError(
        f"Tokenizer not found: {TOKENIZER_PATH}"
    )

print("Loading Knowora INT8 model...", flush=True)

tokenizer = Tokenizer.from_file(
    str(TOKENIZER_PATH)
)

tokenizer.enable_truncation(
    max_length=MAX_SEQUENCE_LENGTH,
    stride=DOC_STRIDE,
    strategy="only_second"
)

session_options = ort.SessionOptions()

session_options.intra_op_num_threads = 1
session_options.inter_op_num_threads = 1

session_options.graph_optimization_level = (
    ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
)

session_options.enable_cpu_mem_arena = False
session_options.enable_mem_pattern = False

session = ort.InferenceSession(
    str(MODEL_PATH),
    sess_options=session_options,
    providers=["CPUExecutionProvider"]
)

print("Knowora model loaded successfully!", flush=True)


def predict_answer(question: str, context: str):

    started_at = time.perf_counter()

    question = question.strip()
    context = context.strip()

    if not question or not context:
        raise ValueError(
            "Question and context are required"
        )

    with inference_lock:

        question_tokens = tokenizer.encode(
            question,
            add_special_tokens=False
        )

        if len(question_tokens.ids) > MAX_QUESTION_LENGTH:
            question = question[
                :question_tokens.offsets[
                    MAX_QUESTION_LENGTH - 1
                ][1]
            ]

        encoding = tokenizer.encode(
            question,
            context
        )

        chunks = [encoding] + encoding.overflowing

        best_score = float("-inf")
        best_answer = ""
        min_null_score = float("inf")

        for chunk in chunks:

            model_inputs = {
                "input_ids": np.array(
                    [chunk.ids],
                    dtype=np.int64
                ),
                "attention_mask": np.array(
                    [chunk.attention_mask],
                    dtype=np.int64
                ),
                "token_type_ids": np.array(
                    [chunk.type_ids],
                    dtype=np.int64
                )
            }

            start_logits, end_logits = session.run(
                ["start_logits", "end_logits"],
                model_inputs
            )

            start_logits = start_logits[0]
            end_logits = end_logits[0]

            null_score = float(
                start_logits[0] + end_logits[0]
            )

            min_null_score = min(
                min_null_score,
                null_score
            )

            sequence_ids = chunk.sequence_ids
            offsets = chunk.offsets

            for start in range(len(chunk.ids)):

                if sequence_ids[start] != 1:
                    continue

                for end in range(
                    start,
                    min(
                        start + MAX_ANSWER_LENGTH,
                        len(chunk.ids)
                    )
                ):

                    if sequence_ids[end] != 1:
                        continue

                    score = float(
                        start_logits[start]
                        + end_logits[end]
                    )

                    if score > best_score:

                        best_score = score

                        best_answer = context[
                            offsets[start][0]:
                            offsets[end][1]
                        ].strip()

        score_difference = (
            min_null_score - best_score
        )

        no_answer = (
            not best_answer
            or score_difference > NULL_THRESHOLD
        )

        if no_answer:
            answer = "No answer found"
            confidence = 0.0

        else:
            answer = best_answer

            margin = np.clip(
                best_score - min_null_score,
                -60,
                60
            )

            confidence = float(
                1 / (1 + np.exp(-margin))
            )

        return {
            "question": question,
            "answer": answer,
            "confidence": round(confidence, 4),
            "inference_time": round(
                time.perf_counter() - started_at,
                4
            ),
            "chunks_processed": len(chunks)
        }