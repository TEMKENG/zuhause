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

# The loopback health probe checks liveness. Tablet clients validate the LAN certificate.
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD python -c "import os, pathlib, ssl, urllib.request; tls = bool(os.getenv('ZUHAUSE_TLS_CERT')) or (pathlib.Path(os.getenv('ZUHAUSE_DATA_DIR', '.')) / 'https-config.json').is_file(); scheme = 'https' if tls else 'http'; port = os.getenv('PORT', os.getenv('ZUHAUSE_PORT', '8765')); urllib.request.urlopen(f'{scheme}://127.0.0.1:{port}/api/health', timeout=3, context=ssl.SSLContext(ssl.PROTOCOL_TLS) if tls else None)"

CMD ["python", "server.py"]
