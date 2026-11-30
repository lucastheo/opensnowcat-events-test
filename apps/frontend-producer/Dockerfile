FROM node:26-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig.json vite.config.ts index.html ./
RUN npm ci
COPY public ./public
COPY src ./src
ARG VITE_BACKEND_URL=http://localhost:4000
ARG VITE_SIMPLE_COLLECTOR_URL=http://localhost:5000
ARG VITE_OPENSNOWCAT_URL=http://localhost:8080
ARG VITE_FRONTEND_APP_ID=frontend-producer
ARG VITE_FRONTEND_USER_ID=
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
ENV VITE_SIMPLE_COLLECTOR_URL=$VITE_SIMPLE_COLLECTOR_URL
ENV VITE_OPENSNOWCAT_URL=$VITE_OPENSNOWCAT_URL
ENV VITE_FRONTEND_APP_ID=$VITE_FRONTEND_APP_ID
ENV VITE_FRONTEND_USER_ID=$VITE_FRONTEND_USER_ID
RUN npm run build

FROM nginx:alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html

RUN printf '#!/bin/sh\nset -e\nesc() { printf "%%s" "$1" | sed "s/\\\\\\\\/\\\\\\\\\\\\\\\\/g; s/\\"/\\\\\\\\\\"/g"; }\nAPP_ID="${FRONTEND_APP_ID:-${VITE_FRONTEND_APP_ID:-}}"\nUID_VAL="${FRONTEND_USER_ID:-${VITE_FRONTEND_USER_ID:-}}"\nCAT_FILE="/usr/share/nginx/html/env-config.js"\n{\n  echo "window.__SNOWCAT_ENV__ = {"\n  echo "  VITE_BACKEND_URL: \\"$(esc "${VITE_BACKEND_URL:-}")\\","\n  echo "  VITE_SIMPLE_COLLECTOR_URL: \\"$(esc "${VITE_SIMPLE_COLLECTOR_URL:-}")\\","\n  echo "  VITE_OPENSNOWCAT_URL: \\"$(esc "${VITE_OPENSNOWCAT_URL:-}")\\","\n  echo "  VITE_OPENSNOWCAT_COLLECTOR_URL: \\"$(esc "${VITE_OPENSNOWCAT_COLLECTOR_URL:-}")\\","\n  echo "  FRONTEND_APP_ID: \\"$(esc "$APP_ID")\\","\n  echo "  FRONTEND_USER_ID: \\"$(esc "$UID_VAL")\\""\n  echo "};"\n} > "$CAT_FILE"\n' > /docker-entrypoint.d/40-env-config.sh && chmod +x /docker-entrypoint.d/40-env-config.sh

RUN echo 'server { \
    listen 3000; \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
