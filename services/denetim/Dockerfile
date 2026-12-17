FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8000

WORKDIR /app

COPY pyproject.toml ./
COPY denetim ./denetim
RUN pip install .

RUN useradd --create-home --uid 1000 app
USER app

EXPOSE 8000

# Barındırma platformu PORT değişkenini verirse onu kullanır; vermezse 8000.
CMD ["sh", "-c", "exec uvicorn denetim.main:app --host 0.0.0.0 --port ${PORT}"]
