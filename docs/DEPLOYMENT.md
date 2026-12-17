# MONTU Deployment — putting the store online

**Status: deploy-ready, not deployed.** Nothing has been bought or
published. This guide is the exact route when Youssef says go.
Two routes are documented: **Hetzner VPS (recommended, cheapest, full
control)** and **Railway (easier, slightly more money)**.
Prices are December 2026 estimates from earlier research — confirm at
signup.

What is already done in code (no action needed):

- Production settings refuse to start with DEBUG on, a weak secret key,
  or wildcard hosts (`DJANGO_ENV=production`).
- Secure cookies, CSRF trusted origins, proxy HTTPS header handling,
  HSTS switch, upload limits, console logging.
- Admin static files via WhiteNoise; media via a Docker volume + Caddy.
- `docker-compose.prod.yml` + `Caddyfile`: Caddy terminates HTTPS
  (automatic Let's Encrypt), routes `/api/` + `/admin/` to Django and
  everything else to Next.js. Database/backend/frontend have **no
  public ports**; only Caddy (80/443) is exposed.
- Frontend production build is same-origin (`/api/`), standalone output,
  security headers, sitemap/robots/OpenGraph.
- Employee role groups auto-created on every start (`setup_roles`).
- Health endpoint `GET /api/health/` (200 ok / 503 degraded).
- Backup/restore scripts (`scripts/backup.sh`, `scripts/restore.sh`),
  tested locally including a scratch-database restore.

What only Youssef can provide: domain + hosting account/payment,
real products/prices/photos, real WhatsApp/Instagram/email, delivery
method + final fee, SMTP email account, Paymob account (later).

---

## Route A — Hetzner VPS (recommended)

Estimate: small VPS ~€6–7/month incl. backups + domain ~$11/year.

### 1. Domain and DNS

1. Buy the domain (example: `montufragrances.com` — **not claimed or bought**;
   MONTU clearance check first, name already used in Egypt);
   check the Instagram handle question first, see launch checklist).
2. In the domain DNS panel add:
   - `A` record: `@` → your server IPv4
   - `A` record: `www` → your server IPv4 (or `CNAME www → @`)
3. Wait for DNS to resolve (`dig montufragrances.com` shows the server IP)
   before first start, so Caddy can get the HTTPS certificate.

### 2. Server

1. Create a Hetzner Cloud server (Ubuntu 24.04/26.04, smallest shared
   vCPU tier is enough to start), add your SSH key, enable backups.
2. SSH in, create a non-root user with sudo, enable the firewall:

```bash
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
```

3. Install Docker Engine + Compose plugin (Docker's official Ubuntu
   instructions), add your user to the `docker` group, log out/in.

### 3. Code and secrets

```bash
git clone https://github.com/Youssef-Ahmed-01/perfume-website.git montu
cd montu
cp .env.example .env.production
```

Edit `.env.production` — every value below is required in production:

```bash
DOMAIN=montufragrances.com
DJANGO_ENV=production
DJANGO_DEBUG=0
DJANGO_SECRET_KEY=<64+ random chars: python3 -c "import secrets; print(secrets.token_urlsafe(64))">
DJANGO_ALLOWED_HOSTS=montufragrances.com,www.montufragrances.com
CORS_ALLOWED_ORIGINS=https://montufragrances.com,https://www.montufragrances.com
CSRF_TRUSTED_ORIGINS=https://montufragrances.com,https://www.montufragrances.com
FRONTEND_URL=https://montufragrances.com
NEXT_PUBLIC_SITE_URL=https://montufragrances.com
POSTGRES_DB=montu
POSTGRES_USER=montu
POSTGRES_PASSWORD=<long random: openssl rand -base64 32>
# Email (real SMTP, otherwise mail is only printed to logs):
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=<provider host>
EMAIL_PORT=587
EMAIL_HOST_USER=<...>
EMAIL_HOST_PASSWORD=<...>
EMAIL_USE_TLS=1
DEFAULT_FROM_EMAIL=MONTU <orders@montufragrances.com>
```

Never commit `.env.production` (it is git-ignored). Keep a copy in a
password manager.

### 4. First start

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.production ps
curl https://montufragrances.com/api/health/
```

Migrations, role groups and static collection run automatically.
Caddy fetches the HTTPS certificate on first request (needs DNS + ports
80/443 open).

### 5. Owner account and catalogue

```bash
# Create YOUR owner account on the server (you type the password):
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec backend python manage.py createsuperuser
```

Do **not** seed the test catalogue in production. Enter real products
in Admin, or restore a prepared database backup (below). Then set real
contact details + delivery figures in Admin → Store settings.

### 6. After HTTPS works

Set `DJANGO_HSTS_SECONDS=31536000` in `.env.production` and restart the
backend. (Caddy already sends HSTS; this aligns Django. Only enable
once you are sure HTTPS stays.)

### 7. Updates

```bash
cd ~/montu && git pull
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec backend python manage.py test   # optional but recommended
```

Note: `NEXT_PUBLIC_*` values are baked into the frontend at build time —
changing the domain means rebuilding (the command above does).

### 8. Backups (do this before launch day)

```bash
# Manual backup (also test the restore!):
COMPOSE_FILE=docker-compose.prod.yml ENV_FILE=.env.production ./scripts/backup.sh
COMPOSE_FILE=docker-compose.prod.yml ENV_FILE=.env.production \
  TEST_RESTORE=1 ./scripts/restore.sh backups/montu-db-<stamp>.dump
```

- Schedule daily backups with cron on the server, e.g. 03:30:
  `30 3 * * * cd ~/montu && COMPOSE_FILE=docker-compose.prod.yml ENV_FILE=.env.production ./scripts/backup.sh >> backups/backup.log 2>&1`
- **Copy backups off the server** (Hetzner Storage Box / your laptop /
  object storage). A backup on the same disk is not a backup.
- Keep at least 7 daily + 4 weekly. Test a scratch restore monthly.
- Media files live in the `media_data` Docker volume; back it up too
  if you upload photos to the server instead of using photo links:
  `docker run --rm -v montu_media_data:/data -v "$PWD/backups":/backup alpine tar czf /backup/media-$(date +%F).tgz -C /data .`
  (volume name prefix = project folder name; check `docker volume ls`).

### 9. Rollback

- Code: `git log --oneline`, then `git checkout <previous-good-commit>`
  and rebuild (step 7). Database migrations are forward-only in
  practice: restore the pre-update backup if a migration broke data.
- Whole server: Hetzner snapshot/backup restore from their console.
- Always take a backup **before** an update (`scripts/backup.sh`).

### 10. Logs and health

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production logs -f backend
curl https://montufragrances.com/api/health/
```

Point a free uptime monitor at `/api/health/` after launch.

---

## Route B — Railway (easier alternative)

Estimate: Hobby plan $5/month including $5 usage; costs grow with usage.

1. Create a Railway project from the GitHub repo.
2. Add a **PostgreSQL** plugin; note its `PG*` variables and map them:
   `POSTGRES_DB/USER/PASSWORD/HOST/PORT` from the plugin values
   (Railway variable references can wire these automatically).
3. Create two services from the repo:
   - **backend**: root `backend/`, Dockerfile build. Start command:
     `python manage.py migrate --noinput && python manage.py setup_roles && python manage.py collectstatic --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --threads 4`
   - **frontend**: root `frontend/`, Dockerfile build, build args
     `NEXT_PUBLIC_API_URL=https://<backend-domain>` and
     `NEXT_PUBLIC_SITE_URL=https://<shop-domain>`. (Different origins on
     Railway, so the API URL is absolute — unlike the Caddy setup.)
     Set `INTERNAL_API_URL=https://<backend-domain>` for the sitemap.
4. Backend env: same production list as Route A step 3, with
   `DJANGO_ALLOWED_HOSTS=<backend-domain>`,
   `CORS_ALLOWED_ORIGINS=https://<shop-domain>`,
   `CSRF_TRUSTED_ORIGINS=https://<shop-domain>,https://<backend-domain>`,
   `FRONTEND_URL=https://<shop-domain>`, `DJANGO_TRUST_PROXY=1`,
   `DJANGO_SECURE_COOKIES=1`.
5. Add the custom domain to the frontend service; Railway issues HTTPS.
   Add the backend domain only if you want Admin on it — Admin lives at
   `https://<backend-domain>/admin/` on this route, and the shop's
   staff Admin link points to same-origin `/admin/`, so either put both
   behind one domain (Route A does this) or bookmark the backend Admin
   URL. This is the main reason Route A is recommended.
6. Backups: use Railway's database backups if available on the plan,
   plus periodic `pg_dump` via `railway connect` — and test a restore.

---

## Environment variables (complete list)

| Variable | Local | Production | Notes |
|---|---|---|---|
| `DJANGO_ENV` | unset | `production` | Turns on safety checks |
| `DJANGO_DEBUG` | `1` | `0` | App refuses DEBUG in production |
| `DJANGO_SECRET_KEY` | dev value | 64+ random chars | Never reuse the dev value |
| `DJANGO_ALLOWED_HOSTS` | localhost/LAN | your domain(s) | Never `*` |
| `CORS_ALLOWED_ORIGINS` | localhost:3000 etc. | `https://your-domain` | Browser API access |
| `CSRF_TRUSTED_ORIGINS` | unset | `https://your-domain` | Admin POSTs |
| `DJANGO_TRUST_PROXY` | unset | `1` behind Caddy/Railway | Only when proxy is sole entry |
| `DJANGO_SECURE_COOKIES` | off | `1` (default in prod) | HTTPS-only cookies |
| `DJANGO_HSTS_SECONDS` | `0` | `31536000` after HTTPS proven | |
| `POSTGRES_DB/USER/PASSWORD/HOST/PORT` | local defaults | real values | Password long + random |
| `DB_SSLMODE` | unset | `require` if managed DB needs it | |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | empty (Caddy) / backend URL (Railway) | Build-time |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | `https://your-domain` | Build-time, sitemap/OG |
| `INTERNAL_API_URL` | `http://backend:8000` | same (Docker) | Server-side sitemap fetch |
| `FRONTEND_URL` | `http://localhost:3000` | `https://your-domain` | Password-reset links |
| `DOMAIN` | — | `montufragrances.com` | Caddy certificate + routing |
| `EMAIL_*`, `DEFAULT_FROM_EMAIL` | console stub | real SMTP | Order + reset emails |
| `GUNICORN_WORKERS/THREADS` | 2/4 | 2/4 to start | Raise with traffic/RAM |
| `LOG_LEVEL` | `INFO` | `INFO` | Console logs |

---

## Pre-launch checklist — DONE vs Youssef-only

### Done in code (verified 2026-12-15)

- [x] Full backend test suite green (offers maths, COD order, stock,
      tracking privacy, auth, roles, Admin dashboard)
- [x] Shop routes, mobile + desktop screenshots, console/overflow check
- [x] Production settings hardening + refusal of unsafe config
- [x] Prod compose + Caddy HTTPS routing; DB/backend not public
- [x] Static (WhiteNoise) + media volume; sitemap/robots/OG/manifest
- [x] Employee roles + Admin dashboard + guides
- [x] Backup + tested scratch restore; health endpoint; logging
- [x] No coupons, Paymob never faked, tracking code+phone privacy

### Only Youssef can do / decide

- [ ] MONTU clearance first (already used in Egypt: VYVOIR, Kemet);
      only then decide handles/domain (`montufragrances.com` in this doc
      is an example only, not claimed or bought)
- [ ] Choose hosting (Hetzner vs Railway), create account, pay
- [ ] Real products, prices, notes, photos (replace 20 test perfumes
      + 3 test bundles)
- [ ] Real WhatsApp, Instagram, contact email → Admin Store settings
- [ ] Delivery method + final fee (70 EGP / free over 2,000 is
      unconfirmed — do not launch promising it)
- [ ] SMTP email account for order confirmations + password resets
- [ ] Returns/exchange policy final wording (placeholder in shop)
- [ ] Trademark: official ITDA/attorney confirmation for MONTU
- [ ] Paymob account when card payment is wanted (stays "coming soon")
- [ ] Final phone test in sunlight on mobile data (launch checklist)
