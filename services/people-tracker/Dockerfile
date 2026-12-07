# People tracker for Video -> Cartoon. CPU image; models are downloaded and checksum-verified at
# build time, so the container needs no network at run time.
#
#   docker build -t people-tracker services/people-tracker
#   docker run --rm -p 127.0.0.1:5190:8080 -e TRACKER_JWT_SIGNING_KEY=... people-tracker

FROM python:3.11-slim-bookworm AS models
WORKDIR /build
COPY scripts/fetch_models.py .
RUN python fetch_models.py /models

FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    TRACKER_MODEL_DIR=/app/models \
    TRACKER_TEMP_DIR=/tmp/tracker
WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY --from=models /models ./models
COPY app ./app

RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin tracker \
    && mkdir -p /tmp/tracker && chown tracker /tmp/tracker
USER tracker

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
    CMD python -c "import urllib.request,os; urllib.request.urlopen('http://127.0.0.1:%s/health' % os.environ.get('PORT','8080'), timeout=4)"

# PORT is set by hosts like Render; 8080 otherwise. No --proxy-headers: the client address is
# the TCP peer, never a header a caller can write.
CMD ["sh", "-c", "exec uvicorn app.main:create_app --factory --host 0.0.0.0 --port ${PORT:-8080} --timeout-keep-alive 30"]
