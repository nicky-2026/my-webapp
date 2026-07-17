#!/usr/bin/env bash
set -euo pipefail

MYSQL_BIN="/c/Program Files/MySQL/MySQL Server 8.4/bin"
DEFAULTS_FILE="D:/mysql-dev-data/my.ini"
LOG_FILE="D:/mysql-dev-data/mysqld.log"
PID_FILE="D:/mysql-dev-data/mysqld.pid"

export PATH="$MYSQL_BIN:$PATH"

if [[ ! -f "$DEFAULTS_FILE" ]]; then
  echo "Missing $DEFAULTS_FILE" >&2
  exit 1
fi

if mysqladmin --defaults-file="$DEFAULTS_FILE" -uroot ping --silent 2>/dev/null; then
  echo "MySQL already accepting connections"
  exit 0
fi

echo "Starting mysqld..."
mysqld --defaults-file="$DEFAULTS_FILE" --console >"$LOG_FILE" 2>&1 &
echo $! >"$PID_FILE"

for i in $(seq 1 30); do
  if mysqladmin --defaults-file="$DEFAULTS_FILE" -uroot ping --silent 2>/dev/null; then
    echo "MySQL is up (pid=$(cat "$PID_FILE"))"
    exit 0
  fi
  sleep 1
done

echo "MySQL failed to become ready. Check $LOG_FILE" >&2
exit 1
