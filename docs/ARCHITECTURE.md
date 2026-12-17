# MONTU — Architecture

> Status: draft, 14 December 2026. MONTU is the working brand name (DEEP -> ANPU (DEEP already used in Egypt), briefly JACKAL on 2026-12-15, back to ANPU on 2026-12-16, then MONTU (pharaoh style) on 2026-12-17; not cleared, already used in Egypt).
> Youssef said on 14 December 2026 that the name is already used and wants a
> replacement. No new name has been chosen yet, so the code and this document
> still say DEEP until he picks one.

## What DEEP is

A perfume e-commerce store for customers in Egypt.

- Site language: English only. An Arabic version was built in the prototype
  and removed completely on Youssef's instruction on 12 December 2026.
  Do not re-add it without a new decision.
- Prices: Egyptian pounds (EGP).
- Mobile-first, and professional on a personal computer (PC) too, using the
  full width instead of leaving large empty gaps.
- Payment: Cash on Delivery from day one (the customer pays cash to the
  courier when the perfume arrives). Online card payment through Paymob is
  "coming soon", is not connected, and must never be faked. The server
  rejects card payment instead of pretending it works.
- Launch size: 50 millilitre (50ml) bottles only, with no size selector.
  Sizes can be added back later when Youssef actually has them.
- No coupon codes anywhere: no coupon field in the cart or checkout, no
  discount line at checkout, and no Coupons section in Admin. Offers apply
  automatically, with no code for the customer to type.

## Where the code lives

- Laptop: `~/deep-website` on Youssef's Ubuntu laptop (dell-g3), reached
  over Tailscale and Secure Shell (SSH) since 14 December 2026.
- GitHub repository: `Youssef-Ahmed-01/perfume-website`. Three commits were
  pushed on 14 December 2026. The plan recorded then was to push after
  every build step.
- The earlier DEEP built inside Muse was a prototype. It cannot be
  published to a public customer link as it is. The laptop codebase is the
  real store Youssef owns.
- Nothing is deployed. There is no public shop, no chosen hosting, and no
  domain yet.

## Stack

| Part | Technology | Folder |
|---|---|---|
| Shop front end | Next.js, TypeScript, Tailwind CSS | `frontend/` |
| Backend | Python, Django, Django REST Framework | `backend/` (apps: `core`, `shop`) |
| Database | PostgreSQL | Docker service `db` |
| Local running | Docker Compose | `docker-compose.yml` |
| Version control | Git and GitHub | — |

Local addresses when running on the laptop:

- Shop: `http://localhost:3000`
- Application Programming Interface (API) health check:
  `http://localhost:8000/api/health/`
- Django Admin: `http://localhost:8000/admin/`

These are local only, not public. Phone testing on the same Wi-Fi or over
Tailscale was documented in the repository README; the exact addresses can
change if the laptop's network address changes, so check the README in the
repository rather than trusting an old address.

## How the parts fit together

1. The customer uses the Next.js shop in a browser, usually on a phone.
2. The shop asks the Django backend for products, bundles, offers,
   settings, reviews, cart prices, checkout, and order tracking through
   the API (see `API.md`).
3. Django reads and writes PostgreSQL. Prices, stock, offer maths, and
   order totals are decided on the server, not trusted from the browser.
4. Youssef manages the store in Django Admin for launch (see
   `ADMIN-GUIDE.md`). A custom Next.js Admin dashboard was the original
   plan and is now deferred for speed. Django Admin is the launch Admin.
5. A guest customer's cart, wishlist, and past orders persist in that
   guest's own browser (local storage) without a login. Clearing browser
   data or using another device means using the order code plus phone
   number, or signing in.

## Data model (backend, `backend/shop/models.py`)

As documented in the repository README:

- `Collection` — Men's, Women's, Unisex groupings.
- `Product` — name, inspired-by perfume name, quote, notes, scent family,
  gender. A Unisex product appears in all three collections (Men's,
  Women's, and Unisex) without being duplicated in the database.
- `ProductVariant` — stock keeping unit (SKU), size in millilitres, price
  in EGP, stock. Launch uses one 50ml variant per perfume.
- `Bundle` and `BundleItem` — a bundle is made of component variants.
  How many bundles can be sold is worked out from component stock.
- `Offer` — automatic offers, managed in Admin (see below).
- `CustomerProfile` — customer roles. The last owner cannot be demoted,
  so nobody can lock everyone out.
- `Address` — saved customer addresses.
- `Order` and `OrderItem` — order items keep a snapshot of what was
  bought. Order status and payment status are separate. An idempotency
  key prevents duplicate orders from double taps or retries.
- `InventoryMovement` — record of stock changes.
- `Review` — only for delivered orders, moderated in Admin before showing.
- `WishlistItem` — a customer's saved perfumes.
- `StoreSettings` — delivery fee, free-delivery threshold, delivery
  estimate, and contact details, edited in Admin.
- `AuditLog` — record of important Admin actions.

## Locked business rules in the backend

These live in `backend/shop/services.py`, per the repository README:

- No coupon codes. Offers apply automatically: Buy X Get Y (the cheapest
  eligible perfume is free), percentage off at a quantity, and flat
  percentage sale. Each offer has a scope: all perfumes, only selected
  perfumes, or all except selected perfumes. Offers run in priority
  order, never double-discount the same perfume, and bundles are excluded
  from offers.
- Free delivery is calculated after offers (Youssef's choice on
  12 December 2026). Order total = subtotal after offers + delivery.
- Stock is checked in total, including bundle components, so a bundle plus
  its own perfume cannot oversell, and quantities cannot go past stock.
- Order creation and stock deduction happen together (atomically): either
  both happen or neither does.
- Cancelling an order restores stock. A delivered order cannot be
  cancelled.
- Egyptian phone numbers are validated, and +20 / 0020 formats are
  normalised so tracking still matches.
- Order tracking requires both the order code and the checkout phone
  number, never the phone number alone. Tracking never reveals the
  customer's address, name, or email.
- Lost-code recovery requires matching name, email, and phone, and reveals
  only the order code, status, and city or governorate, never the street
  address.

## Design direction

- "Balanced Botanical Luxury — Botanical Editorial Design": depth,
  individuality, nature, understated luxury.
- Off-white and cream throughout, with charcoal text and buttons. Youssef
  rejected the green colour scheme; Forest Green `#183D32` is no longer a
  primary brand colour.
- Palette: Warm Ivory `#F3EEDF`, Charcoal `#252722`, Muted Sand
  `#B9A98B`, Earth Brown `#765C43`, Soft Stone `#E5DFD1`.
- Colour is by scent family, not by Men's / Women's / Unisex: dusty rose
  for floral, deep brown and gold for oud and woody, caramel amber for
  gourmand (warm and sweet), sage for fresh, ivory and silver/greige for
  musk and clean, bronze for spice, and plum for the night. The shop stays
  neutral cream and charcoal; the Shop by mood buttons carry the colours
  and fill when selected. There is no separate scent palette.
- Guiding principle: easy and simple, but heavily impressive. Solve
  crowding by removing or merging, never by adding. Perfumes with Add
  buttons should appear on the first phone screen.
- Do not use fake product photography and do not invent product
  information, descriptions, notes, or claims. Use replaceable
  placeholders until real brand assets and product images are provided.

## Shop behaviour that must be kept

From the rebuild brief and the Shopify-level user experience (UX)
checklist:

- Main shop shows perfumes only. Bundles have their own tab, in a compact
  grid (2 across on phone, 3 on tablet, 4 on PC), with one compact bundles
  banner below the product grid.
- Navigation: All Products, Bundles, and Collection: Men's, Women's, and
  Unisex (with apostrophes). No standalone Male / Female / Unisex entries,
  because they duplicated Collections. Collection navigation lives in the
  sidebar.
- The Perfumes / Bundles tabs stay in place at the top of the shop, under
  the header and above search, and scroll away naturally with the page.
  Only the slim menu / logo / account / cart header stays pinned.
  Full-width sidebar on phone, 400 pixel sidebar on laptop. No guest popup.
- Search and sort are one slim row. Live search with a clear button matches
  the MONTU product name and the inspired-by perfume name. Bundle search
  also matches what is inside a bundle.
- Cards are simple: photo, one meta line, name, inspired-by, price, and
  one taller Add button on one line. The quote is on the perfume page.
  Stock shows only when low or gone. Quick view is a small eye circle at
  the photo's bottom-left; the wishlist heart is a matching circle at the
  bottom-right, with no overlap.
- Shop buttons jump smoothly to the top of the grid. Back from a product
  page restores the shopper's exact place: page, filter, and scroll.
- Perfume page order on phone: name, price, offer, quantity and Add, and
  delivery and Cash on Delivery information first, then story and notes.
  Related perfumes are by scent family. Three-image gallery (bottle, notes
  flat-lay, box-in-hand) with zoom; images are templates until real photos
  exist.
- 12 perfumes per page. The 3-question scent finder sits under pagination.
- Cart: one checkout button, Continue as a text link, bigger quantity
  buttons, a free-delivery progress bar calculated after offers, and an
  add-to-cart message that does not block thumb scrolling or cover the
  sticky buy bar.
- Checkout: governorate starts unchosen (never silently Cairo), inline
  errors at the field, Egyptian phone and address validation, optional
  instructions are tap-to-open, and the order summary stays visible.
- Reviews only from delivered orders, moderated in Admin. No fake social
  proof, ever.

## Security rules

- Admin access must never appear to, or be reachable by, customers from the
  public shop. There is no Admin link anywhere in the public shop. (The
  Muse prototype used five taps on the logo to show the Admin sign-in
  form; the real build uses protected Admin routes instead.)
- No Django superuser or Admin account has been created on the laptop yet.
  Youssef creates his own when he is ready (see `ADMIN-GUIDE.md`). A
  temporary test admin existed in the prototype only and is to be deleted;
  it does not replace Youssef's own account.
- Customer accounts (register, login, forgot password) are being added.
  Until they work end to end, login must not be faked.
- Admin can reset a customer's password. Roles and permissions are
  enforced on the server.

## Build status (14 December 2026, honest)

- Step 3 done: data model, Django Admin, and the offers / checkout /
  tracking API, with 28 backend tests passing as reported.
- Step 4 done as a first build: shop front end (tabs, live search, mood
  colours, cart, Cash on Delivery checkout, tracking), verified on the
  laptop with a test order placed and cleaned up.
- Important: Youssef said the visual parity of the rebuilt shop with the
  approved prototype failed. A recovery fix is in progress. Do not treat
  the current front end as visually approved until Youssef confirms it on
  his phone.
- Customer authentication is being added.
- Decision for speed: launch with Django Admin. The custom Next.js Admin
  dashboard is deferred, not cancelled.
- The catalogue is test data: 20 test perfumes and 3 test bundles, all
  names, prices, and images test-only. Replace with real products, prices,
  and photos before launch.
- No live offers. Real WhatsApp number, Instagram, and contact email are
  empty in settings and were not invented.
- Delivery figures in settings (70 EGP, free over 2,000 EGP, 2–5 business
  days) are unconfirmed defaults. Do not change the fee until Youssef
  chooses the delivery method and fee option (see `DECISIONS.md`).
- No deployment, no hosting purchase, no domain, Paymob not connected,
  final brand name not chosen.

## Deployment options (not chosen, estimates)

- Recommended: one small Hetzner virtual private server (VPS) running
  Docker Compose, roughly €6–7 per month including backups, plus a domain
  at about $11 per year. Estimate only; confirm at signup.
- Easier alternative: Railway Hobby, $5 per month including $5 of usage.
  Estimate only; confirm at signup.
- Free tiers were advised against for a real store.
- Deployment is the last step, after the shop works locally and Youssef
  approves it on his phone.
