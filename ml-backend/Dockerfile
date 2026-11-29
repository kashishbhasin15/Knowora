FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    OMP_NUM_THREADS=1 \
    OPENBLAS_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    TOKENIZERS_PARALLELISM=false \
    HF_HUB_DISABLE_XET=1 \
    HF_HUB_DOWNLOAD_TIMEOUT=120

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .
COPY inference.py .
COPY download_model.py .

COPY model/tokenizer/ ./model/tokenizer/

EXPOSE 8000

CMD ["sh", "-c", "python download_model.py && exec gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 1 --timeout 180 --access-logfile - --error-logfile - app:app"]