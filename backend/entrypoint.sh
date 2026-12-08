#!/bin/sh
set -e

echo "Waiting for database..."

until python - <<'EOF'
import os, socket
host = os.environ.get("DATABASE_HOST")
port = int(os.environ.get("DATABASE_PORT", 5432))
s = socket.socket()
s.settimeout(1)
s.connect((host, port))
s.close()
EOF
do
  sleep 1
done

echo "Running database migrations..."
python manage.py migrate --noinput

echo "Starting Gunicorn..."
exec gunicorn backend.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers 3 \
  --timeout 120
