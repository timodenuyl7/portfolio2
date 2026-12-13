# Astarte Server Setup — GroupieCooked & Astarte Bier Clicker + Leden Scorebord

Met deze bestanden draai je **alleen de twee games** onder:
- `https://hgdastarte.nl/GroupieCooked/`
- `https://hgdastarte.nl/AstarteBierClicker/`

Jouw hoofdwebsite blijft gewoon op `timodenuyl.nl` via GitHub + Google AI Studio staan.
Het scorebord reset **automatisch elke 1e maandag van de maand om 12:00** (Europe/Amsterdam, tegelijk met het luchtalarm) en actieve leden kunnen optioneel hun eigen scorebordnaam aanpassen.

---

## Stap 1 — Database-tabel toevoegen (`members-db`)

Log via Tailscale in op de server (`ssh marijn@100.69.156.23`) en voer het SQL-bestand uit op `members-db`:

```bash
cd /srv/timo-site
docker exec -i members-db psql -U postgres -d astarte < /srv/timo-site/astarte-server/001_game_scores.sql
```
*(Check zo nodig eerst `POSTGRES_USER` en `POSTGRES_DB` in `/opt/stack/.env`.)*

---

## Stap 2 — API-endpoints toevoegen (`members-api`)

1. Kopieer `astarte-server/scores.ts` naar `/opt/stack/members-api/src/routes/scores.ts`.
2. Controleer bovenin `scores.ts` of de imports `../db` en `../middleware/auth` overeenkomen met de andere routes in `/opt/stack/members-api/src/routes/`.
3. Registreer `scoreRoutes` in de Fastify-app onder `/api/v1`:
   ```ts
   import { scoreRoutes } from "./routes/scores";
   await app.register(scoreRoutes, { prefix: "/api/v1" });
   ```
4. Herbouw en herstart `members-api`:
   ```bash
   cd /opt/stack && sudo docker compose up -d --build members-api
   ```

---

## Stap 3 — GitHub-repo clonen & automatisch updaten

```bash
sudo mkdir -p /srv/timo-site
sudo chown -R marijn:www-data /srv/timo-site
git clone <JOUW_GITHUB_REPO_URL> /srv/timo-site
sudo find /srv/timo-site -type d -exec chmod 2775 {} +
sudo find /srv/timo-site -type f -exec chmod 664 {} +
```

Voor automatische updates vanuit GitHub (elke 5 minuten):
```bash
sudo cp /srv/timo-site/astarte-server/sync-games.sh /usr/local/bin/sync-astarte-games.sh
sudo chmod +x /usr/local/bin/sync-astarte-games.sh
# Voeg met `sudo crontab -e` toe:
# */5 * * * * /usr/local/bin/sync-astarte-games.sh >> /var/log/astarte-games-sync.log 2>&1
```

---

## Stap 4 — Caddy mount & routes toevoegen

1. Voeg in `/opt/stack/docker-compose.yml` bij de `caddy` container onder `volumes:` toe:
   ```yaml
   - /srv/timo-site:/srv/timo-site:ro
   ```
2. Neem de `handle /GroupieCooked*` en `handle /AstarteBierClicker*` blokken uit `astarte-server/Caddyfile.snippet` over in `/opt/stack/Caddyfile` (vóór het laatste algemene `handle`-blok van `/srv/members-app`).
3. Herlaad Caddy:
   ```bash
   cd /opt/stack && sudo docker compose up -d --force-recreate caddy
   ```

Daarna zijn de spellen live op `https://hgdastarte.nl/GroupieCooked/` en `https://hgdastarte.nl/AstarteBierClicker/`.
Elke 1e maandag om 12:00 schakelt het scorebord vanzelf over naar de nieuwe maandperiode (oude maanden blijven als historie in `game_scores` bewaard, en gekozen scorebordnamen in `game_member_profiles` blijven behouden).
