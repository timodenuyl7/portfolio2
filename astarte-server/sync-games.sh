#!/usr/bin/env bash
set -euo pipefail

# Zet dit script bijv. in /usr/local/bin/sync-astarte-games.sh
# En laat het elke 5 minuten of per webhook/cron draaien zodat AI Studio -> GitHub
# automatisch op hgdastarte.nl staat:
#   chmod +x /usr/local/bin/sync-astarte-games.sh

REPO_DIR="/srv/timo-site"

if [ ! -d "$REPO_DIR/.git" ]; then
  echo "Clone eerst je GitHub repo naar $REPO_DIR"
  exit 1
fi

cd "$REPO_DIR"
git fetch origin main --quiet
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse origin/main)

if [ "$LOCAL" != "$REMOTE" ]; then
  git reset --hard origin/main --quiet
  chown -R marijn:www-data "$REPO_DIR"
  find "$REPO_DIR" -type d -exec chmod 2775 {} +
  find "$REPO_DIR" -type f -exec chmod 664 {} +
  echo "$(date -Iseconds) - Games bijgewerkt naar $REMOTE"
fi
