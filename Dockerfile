# ─────────────────────────────────────────────────────────────
# Stage 1 – Build React frontend
# ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build          # produces /app/frontend/dist


# ─────────────────────────────────────────────────────────────
# Stage 2 – Install Python backend dependencies
# ─────────────────────────────────────────────────────────────
FROM python:3.12-slim AS backend-builder
WORKDIR /app/backend

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc libfreetype6-dev libjpeg-dev liblcms2-dev \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt


# ─────────────────────────────────────────────────────────────
# Stage 3 – Final image  (nginx + uvicorn via supervisord)
# ─────────────────────────────────────────────────────────────
FROM python:3.12-slim
WORKDIR /app

# ── Runtime system packages ──────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
    nginx supervisor libpq5 libfreetype6 libjpeg62-turbo liblcms2-2 \
    && rm -rf /var/lib/apt/lists/*

# ── Python packages from builder ────────────────────────────
COPY --from=backend-builder /usr/local/lib/python3.12/site-packages \
                             /usr/local/lib/python3.12/site-packages
COPY --from=backend-builder /usr/local/bin /usr/local/bin

# ── Backend source ───────────────────────────────────────────
COPY backend/ /app/backend/

# ── Frontend static files ────────────────────────────────────
COPY --from=frontend-builder /app/frontend/dist /usr/share/nginx/html

# ── nginx config (serves static + proxies /api/ → uvicorn) ──
RUN rm /etc/nginx/sites-enabled/default 2>/dev/null || true
COPY <<'NGINX' /etc/nginx/conf.d/default.conf
server {
    listen 80;

    # Serve React SPA
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Proxy API requests to uvicorn
    location /api/ {
        proxy_pass         http://127.0.0.1:8000;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_read_timeout 120s;
    }
}
NGINX

# ── supervisord config ───────────────────────────────────────
COPY <<'SUPERVISOR' /etc/supervisor/conf.d/app.conf
[supervisord]
nodaemon=true
logfile=/var/log/supervisor/supervisord.log
pidfile=/var/run/supervisord.pid

[program:uvicorn]
command=uvicorn main:app --host 127.0.0.1 --port 8000
directory=/app/backend
autostart=true
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0

[program:nginx]
command=nginx -g "daemon off;"
autostart=true
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0
SUPERVISOR

EXPOSE 80

# DATABASE_URL must be supplied at runtime, e.g.:
#   docker run -e DATABASE_URL=postgresql://... -p 80:80 invoice-app
ENV DATABASE_URL=""
ENV ALLOWED_ORIGINS="http://localhost"

CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/supervisord.conf"]
