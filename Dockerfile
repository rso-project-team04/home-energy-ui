# The image carries only the page. Routing to the backend services is supplied
# by the Helm chart as a ConfigMap mounted at /etc/nginx/conf.d/default.conf,
# so the upstream Service names follow the Helm release instead of being baked
# in here.
# FROM nginx:1.27-alpine
# COPY index.html /usr/share/nginx/html/index.html
# EXPOSE 80

# 1. faza: Gradnja aplikacije (Build)
FROM docker.io/library/node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build -- --configuration=production

# 2. faza: Strežba z Nginx (Production)
FROM docker.io/library/nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/ui-service/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]