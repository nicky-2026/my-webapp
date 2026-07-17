#!/usr/bin/env bash
set -euo pipefail

MYSQL_BIN="/c/Program Files/MySQL/MySQL Server 8.4/bin"
DEFAULTS_FILE="D:/mysql-dev-data/my.ini"
PID_FILE="D:/mysql-dev-data/mysqld.pid"

export PATH="$MYSQL_BIN:$PATH"

if [[ -f "$DEFAULTS_FILE" ]]; then
  mysqladmin --defaults-file="$DEFAULTS_FILE" -uroot shutdown 2>/dev/null || true
fi

if [[ -f "$PID_FILE" ]]; then
  kill "$(cat "$PID_FILE")" 2>/dev/null || true
  rm -f "$PID_FILE"
fi

echo "MySQL stop requested"
