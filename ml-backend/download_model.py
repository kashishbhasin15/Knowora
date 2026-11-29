import os
from pathlib import Path

from dotenv import load_dotenv
from huggingface_hub import hf_hub_download

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "model"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

HF_TOKEN = os.getenv("HF_TOKEN")

HF_MODEL_REPO = os.getenv(
    "HF_MODEL_REPO",
    "kashishbhasin15KB/knowora-qa-int8"
)

HF_MODEL_FILENAME = os.getenv(
    "HF_MODEL_FILENAME",
    "knowora_qa_int8.onnx"
)

MODEL_PATH = MODEL_DIR / HF_MODEL_FILENAME


def download_model():

    if MODEL_PATH.exists() and MODEL_PATH.stat().st_size > 0:

        print("ONNX model already available.", flush=True)

        print(
            f"Model size: "
            f"{MODEL_PATH.stat().st_size / (1024 ** 2):.2f} MiB",
            flush=True
        )

        return str(MODEL_PATH)

    if not HF_TOKEN:
        raise RuntimeError("HF_TOKEN is not configured")

    print("Downloading Knowora model...", flush=True)
    print(f"Repository: {HF_MODEL_REPO}", flush=True)

    downloaded_path = hf_hub_download(
        repo_id=HF_MODEL_REPO,
        filename=HF_MODEL_FILENAME,
        token=HF_TOKEN,
        local_dir=str(MODEL_DIR)
    )

    downloaded_path = Path(downloaded_path)

    if (
        not downloaded_path.exists()
        or downloaded_path.stat().st_size == 0
    ):
        raise RuntimeError("Model download failed")

    print("Model downloaded successfully!", flush=True)

    print(
        f"Model size: "
        f"{downloaded_path.stat().st_size / (1024 ** 2):.2f} MiB",
        flush=True
    )

    return str(downloaded_path)


if __name__ == "__main__":
    download_model()