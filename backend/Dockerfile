FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN python manage.py collectstatic --noinput \
 && adduser --disabled-password --gecos "" jackal \
 && mkdir -p /app/media /app/staticfiles \
 && chown -R jackal:jackal /app
USER jackal
EXPOSE 8000
# Workers/threads are tuned by env in production (see DEPLOYMENT.md).
CMD ["sh", "-c", "gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers ${GUNICORN_WORKERS:-2} --threads ${GUNICORN_THREADS:-4} --timeout 60 --access-logfile - --error-logfile -"]
