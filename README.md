# MONTU

Perfume e-commerce store for Egypt. Bilingual English/Arabic (full RTL
Arabic, re-added 2026-12-16 at Youssef instruction — EN|عربي switcher in
header/sidebar/footer, choice saved in browser + cookie + `?lang=` link),
prices in EGP (ج.م in Arabic, Western numerals), mobile-first.
Cash on Delivery from day one; card payment (Paymob) is coming soon and not
connected yet — the server rejects card payment instead of faking it.


## Brand: MONTU (renamed 2026-12-17, pharaoh style)
Brand history: DEEP -> ANPU (DEEP already used in Egypt), briefly JACKAL on 2026-12-15, back to ANPU on 2026-12-16, then MONTU (pharaoh style) on 2026-12-17 at Youssef's instruction.
Logo: seated falcon + tall gold spear (logo No.1, same as the bottle).
**MONTU is a working name, not cleared:** it is already used as a perfume
product name in Egypt (VYVOIR, Kemet Perfume). Do not claim handles, buy a
domain or print labels until a proper Egypt Class 3 / handle / domain
check is done. Domain/handle examples in docs/config are examples only,
not claimed or bought. Logo files live in `frontend/public/brand/`
(compact header logo, full footer logo, favicons). Internal names that still
say "deep" (folder `~/deep-website`, database name/user, localStorage keys)
are technical identifiers kept to avoid breakage; customers never see them.

## Database tool (DBeaver)
PostgreSQL runs in Docker and is published on **localhost only**
(`127.0.0.1:5432`). In DBeaver: New Connection -> PostgreSQL ->
Host `localhost`, Port `5432`, Database `deep`, Username `deep`,
Password: the `POSTGRES_PASSWORD` value in `docker-compose.yml` / your `.env`.
Never share that password or expose port 5432 publicly.

## Stack
- Frontend: Next.js + TypeScript + Tailwind CSS (`frontend/`)
- Backend: Django + Django REST Framework (`backend/`, apps: `core`, `shop`)
- Database: PostgreSQL
- Docker Compose for local development

## Run locally
```bash
cp .env.example .env   # local dev defaults only
docker compose up -d --build
docker compose run --rm backend python manage.py seed_test_catalogue  # TEST data only
```
Then open:
- Shop (frontend): http://localhost:3000
- API health: http://localhost:8000/api/health/
- Django Admin: http://localhost:8000/admin/

## Create your Admin account (Youssef only)
No admin account exists yet, on purpose. Create your own superuser — you type
the password yourself in your Terminal, never send it in chat:
```bash
cd ~/deep-website
docker compose run --rm backend python manage.py createsuperuser
```

## Languages (English / Arabic)
Customer shop is fully bilingual: every customer string lives in
`frontend/src/lib/i18n.tsx` (English + Arabic side by side). Arabic is
full RTL (mirrored sidebar/drawer/arrows, IBM Plex Sans Arabic via
next/font, no letter-spacing on Arabic, phone/order codes stay
left-to-right). Product/bundle/offer/collection Arabic text is
Admin-editable (`*_ar` fields, migration `0005_arabic_bilingual`);
empty Arabic fields fall back to English. Search works in Arabic and
English. Admin itself stays English. See ADMIN-GUIDE §5/§11.

## Tests
```bash
docker compose run --rm backend python manage.py test shop core
```

## Data model (`backend/shop/models.py`)
Collection, Product (inspired-by, quote, notes, scent family, gender;
Unisex appears in Men's/Women's/Unisex without duplication), ProductVariant
(SKU, size_ml, EGP price, stock), Bundle + BundleItem (component variants,
availability derived from component stock), Offer, CustomerProfile (roles;
last owner cannot be demoted), Address, Order + OrderItem snapshots
(order/payment status separate, idempotency key), InventoryMovement,
Review (delivered orders only, moderated), WishlistItem, StoreSettings
(delivery/contact, edited in Admin), AuditLog.

Locked rules in `backend/shop/services.py`: no coupon codes; offers apply
automatically (Buy X Get Y cheapest free, percent-at-quantity, flat percent;
scope all / only selected / all except selected; priority order; never
double-discount; bundles excluded); free delivery calculated after offers;
aggregate stock validation incl. bundle components; atomic order creation
and stock deduction; cancel restores stock, delivered cannot cancel;
Egyptian phone validation (+20/0020 normalised); tracking requires order
code + phone and never reveals address/name/email; lost-code recovery
(name+email+phone) reveals only code/status/city.

## API (base http://localhost:8000/api/)
Public read: `GET collections/`, `GET products/` (`?search=` matches English
name + Arabic name + inspired-by, `?collection=mens|womens|unisex`, `?scent_family=`,
`?ordering=price_asc|price_desc|newest`, 12 per page), `GET products/<slug>/`,
`GET bundles/` (search also matches bundle contents), `GET offers/` (live only),
`GET settings/`, `GET reviews/` (approved only).
Public actions: `POST cart/quote/`, `POST checkout/` (guest Cash on Delivery,
send `idempotency_key` to prevent duplicates), `POST orders/track/`
(code + phone), `POST orders/recover-code/` (name + email + phone).
Signed-in: `GET my-orders/`, `POST my-orders/<code>/cancel/`, `wishlist/`,
`POST reviews/` (delivered order item, starts unapproved).
Admin-only writes: POST/PUT/DELETE on collections/products/bundles/offers
(staff users only; Admin is never linked from the public shop).

## Shop front end (Step 4, 2026-12-14)
Routes: / shop (Perfumes/Bundles tabs, live search, sort, Shop-by-mood
colours, pagination 12/page, wishlist; MIXI-simple 2026-12-16: no
quick view/scent finder/bundles banner, Featured + collection tiles),
/product/<slug>, /bundle/<slug>, /cart (redirects to shop, drawer
opens — drawer is the only cart),
/checkout (guest Cash on Delivery only; Paymob not connected and
not shown to shoppers), /track
(order code + phone, lost-code recovery, guest orders on this device),
/contact, /account (sign-in UI only — backend auth endpoints are the
next step, login is not faked), /wishlist, /policies.
Guest cart/wishlist/orders persist in the browser (localStorage).
No admin link anywhere in the public shop; no coupon field anywhere.
Product/bundle images are elegant TEST placeholders until real photos
are added in Admin. Contact details are empty in StoreSettings and the
Contact page says so honestly — never invent them.
Phone testing on the same Wi-Fi: open http://192.168.1.10:3000
(laptop LAN IP; update docker-compose ALLOWED_HOSTS/CORS if it changes),
or via Tailscale http://100.107.37.11:3000. Local only — not public.

## Status
2026-12-15 QA + deploy-readiness pass: full test suite green (61 tests),
live end-to-end checks (offers maths, guest/signed-in Cash on Delivery
orders, stock, tracking privacy, auth, employee roles), mobile/desktop
screenshots, easy Admin dashboard with role groups (Manager / Order /
Inventory / Content; owner = the single superuser), production compose
+ Caddy HTTPS config, backup/restore tested. See docs/DEPLOYMENT.md,
docs/ADMIN-GUIDE.md, docs/EMPLOYEES-AND-ADMINS.md, docs/PERFORMANCE.md.
Catalogue in the database is the seeded TEST set (20 perfumes, 3 bundles,
marked `is_test`) — replace with real products, prices and photos before
launch. No live offers, no real contact details, delivery figures in
StoreSettings (70 EGP / free over 2,000 EGP / 2-5 days) are configurable
defaults, not final until confirmed. Not deployed yet.
Design: Warm Ivory #F3EEDF / Charcoal #252722, colour by scent family
(not gender), no coupon codes, offers automatic from Admin.

## Documentation
- [Diff audit vs prototype](docs/DIFF-AUDIT.md)
- [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Admin guide](docs/ADMIN-GUIDE.md)
- [Launch checklist](docs/LAUNCH-CHECKLIST.md) · [Decisions](docs/DECISIONS.md)
- [Deployment](docs/DEPLOYMENT.md) · [Employees & admins](docs/EMPLOYEES-AND-ADMINS.md) · [Performance](docs/PERFORMANCE.md)
- Production: `docker-compose.prod.yml` + `Caddyfile` (see Deployment). Backups: `scripts/backup.sh` / `scripts/restore.sh`.
- Brand identity lives in `frontend/src/lib/brand.ts` (one place to rename).
- Customer accounts: register/login/forgot-password at `/account` (email is console-stub until SMTP env vars are set — see `.env.example`).
- Launch Admin is the customised Django Admin dashboard (cards, offer presets, role groups) — see docs/ADMIN-GUIDE.md.
