# Deploying Webqa version 2

Prepared 2026-12-15. **Not deployed yet.** The live webqa.co is still version 1 (Laravel) on the Hostinger VPS
(Ubuntu 24.04). Decide with Amit how version 2 takes over before pointing the domain at it.

What runs on the server (`docker-compose.yml` in this folder):

| Service | What it is |
|---|---|
| `postgres` | PostgreSQL 17. Data in the Docker volume `webqa_postgres-data`. Not reachable from outside the server. |
| `migrate` | Applies database migrations, then stops. Runs on every deploy before the app starts. |
| `web` | The app (website, API, test runner), built from `../Dockerfile`. Listens on `127.0.0.1:3000`. |

## First time on the server

1. Install Docker (Engine + Compose plugin): https://docs.docker.com/engine/install/ubuntu/
2. Copy the `Code/webqa-v2` folder to the server (git clone or rsync), without `node_modules`, `.next` or `.data`.
3. In `deploy/`:
   ```bash
   cp production.env.example production.env
   ```
   Set `POSTGRES_PASSWORD` to a long random string (`openssl rand -hex 24`). Keep this file on the server only.
4. Build and start:
   ```bash
   docker compose --env-file production.env up -d --build
   ```
5. Check: `curl http://127.0.0.1:3000/api/health` should print `{"ok":true,"db":"postgres",...}`.
6. Send the domain to the app through the web server. The VPS already has one for version 1, so either add a site
   to it or replace it with Caddy. nginx example:
   ```nginx
   location / {
     proxy_pass http://127.0.0.1:3000;
     proxy_set_header Host $host;
     proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
     proxy_set_header X-Forwarded-Proto $scheme;
     proxy_read_timeout 300s;   # tool pages can check many URLs in one request
   }
   ```
   Caddy example: `webqa.co { reverse_proxy 127.0.0.1:3000 }`.
   The proxy must **append** the visitor's address to `X-Forwarded-For` (both examples do): the rate limit uses
   the last entry.

## Test address: new.webqa.co (agreed 2026-12-16)

Version 2 runs at https://new.webqa.co while version 1 stays on webqa.co. In `production.env` set
`SITE_URL=https://new.webqa.co` and `WEBQA_NOINDEX=1` (every page is sent with `X-Robots-Tag: noindex`, so the copy
does not compete with webqa.co in search results). DNS: an `A` record `new` -> `187.124.242.60`. When version 2 takes
over webqa.co: set `SITE_URL=https://webqa.co`, empty `WEBQA_NOINDEX`, rebuild.

## Every later deploy

```bash
git pull            # or copy the new files
cd deploy
docker compose --env-file production.env up -d --build
```

Migrations run first; if they fail the old app keeps running. Check `/api/health` afterwards.

## Backups

The tests live only in PostgreSQL. Back it up daily, e.g. with cron:

```bash
docker compose -f /path/to/deploy/docker-compose.yml exec -T postgres pg_dump -U webqa -Fc webqa > /backups/webqa-$(date +%F).dump
```

Restore: `pg_restore -U webqa -d webqa --clean <file>` inside the postgres container. Keep copies off the server too.

## Safety notes

- Leave `WEBQA_ENABLE_ADMIN` empty: the admin section has no real login yet. With it empty every `/admin` address
  answers 404.
- The app refuses to start in production without `DATABASE_URL` (no silent fallback to the embedded database).
- Logs: `docker compose logs -f web`.
- Version 1 data is not imported. Test ids continue from version 1's last id (102281); importing old tests is a
  separate job (`insertTestWithId` in `packages/db`).
