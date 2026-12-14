# DEEP

Perfume e-commerce store for Egypt. English only, prices in EGP, mobile-first.
Cash on Delivery from day one; card payment (Paymob) is coming soon and not connected yet.

## Stack
- Frontend: Next.js + TypeScript + Tailwind CSS (`frontend/`)
- Backend: Django + Django REST Framework (`backend/`)
- Database: PostgreSQL
- Docker Compose for local development

## Run locally
```bash
cp .env.example .env   # local dev defaults only
docker compose up -d --build
```
Then open:
- Shop (frontend): http://localhost:3000
- API health: http://localhost:8000/api/health/
- Django admin: http://localhost:8000/admin/ (no admin account exists yet - create one deliberately later)

Useful commands:
```bash
docker compose ps
docker compose logs -f
docker compose down        # stop (data volume is kept)
```

## Status
Scaffold only (2026-12-14): landing placeholder + API health endpoint.
No real products, prices, contact details, offers, or admin accounts yet.
Design: Warm Ivory #F3EEDF / Charcoal #252722, colour by scent family (not gender),
no coupon codes, offers automatic from Admin, free delivery calculated after offers.
