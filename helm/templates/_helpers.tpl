{{/*
Template helpers for the UI chart.
*/}}

{{- define "ui.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "ui.fullname" -}}
{{- default (include "ui.name" .) .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "ui.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/* Common labels. Call with the root context ($). */}}
{{- define "ui.labels" -}}
helm.sh/chart: {{ include "ui.chart" . }}
app.kubernetes.io/part-of: delivery-app
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{/* Selector labels. Call with the root context ($). */}}
{{- define "ui.selectorLabels" -}}
app.kubernetes.io/name: {{ include "ui.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/component: ui
{{- end -}}

{{/*
The nginx config. Serves the page and forwards /api/... to the backend
services, so the browser only ever talks to this one address. Upstream hosts
come from .Values.backends. Defined as a template so the Deployment can both
mount it and checksum it (rolling the pod when routing changes).
*/}}
{{- define "ui.nginxConf" -}}
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    {{- if .Values.backends.telemetry }}

    # Telemetry API. No path after the address: the service expects /api/telemetry.
    location /api/telemetry/ {
        proxy_pass {{ .Values.backends.telemetry }};

        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    {{- end }}

    # Devices API
    location /api/ {
        proxy_pass {{ .Values.backends.devices }}/;

        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Angular application
    location / {
        try_files $uri $uri/ /index.html;
    }
}
{{- end -}}
