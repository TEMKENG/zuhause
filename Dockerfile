FROM python:3.12-slim

WORKDIR /app

COPY server.py index.html ./
COPY backend/ ./backend/
COPY static/ ./static/
RUN mkdir -p /data /app/media

ENV ZUHAUSE_HOST=0.0.0.0 \
    ZUHAUSE_PORT=8765 \
    ZUHAUSE_DATA_DIR=/data \
    ZUHAUSE_SINGLE_INSTANCE=0 \
    PYTHONUNBUFFERED=1

EXPOSE 8765

VOLUME ["/data", "/app/media"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8765/api/health', timeout=3)"

CMD ["python", "server.py"]
