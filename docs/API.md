# JACKAL — API

> Status: draft, 14 December 2026. This document describes the backend
> Application Programming Interface (API) as read from the repository copy
> at `/tmp/deepfix/backend/shop/urls.py`, `/tmp/deepfix/backend/config/urls.py`,
> `/tmp/deepfix/backend/core/urls.py`, and the repository `README.md`.
> Request and response field details below the endpoint list were not all
> verified against the view and serializer code, so treat field names as
> "confirm in code" unless stated. See "Not verified" at the end.

## Base address

Local development only:

```text
http://localhost:8000/api/
```

Django Admin is separate, at `http://localhost:8000/admin/`, and is never
linked from the public shop.

## Health check

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `health/` | Public | Check the backend is running. |

Defined in `backend/core/urls.py`.

## Public read endpoints

Anyone can read these. No login needed.

| Method | Path | Purpose |
|---|---|---|
| GET | `collections/` | List collections (Men's, Women's, Unisex). |
| GET | `products/` | List perfumes, 12 per page. |
| GET | `products/<slug>/` | One perfume by its slug. |
| GET | `bundles/` | List bundles. |
| GET | `bundles/<slug>/` | One bundle by its slug (standard router detail route; confirm in code). |
| GET | `offers/` | Live offers only. |
| GET | `settings/` | Store settings the shop needs, such as delivery fee, free-delivery threshold, delivery estimate, and contact details. |
| GET | `reviews/` | Approved reviews only. |

Product list options, per the repository README:

- `?search=` matches the JACKAL product name and the inspired-by perfume name.
- `?collection=mens|womens|unisex` filters by collection. A Unisex perfume
  appears in all three collections without database duplication.
- `?scent_family=` filters by scent family (the Shop by mood colours).
- `?ordering=price_asc|price_desc|newest` sorts the list.
- Results are paginated at 12 perfumes per page.

Bundle search also matches what is inside a bundle, so searching for a
perfume name can find a bundle that contains it.

Notes:

- There is no coupon endpoint. DEEP does not use coupon codes.
- Card payment through Paymob is not connected. Checkout must not fake it;
  the server rejects card payment.
- Contact details in settings are currently empty. The shop must say so
  honestly and never invent a WhatsApp number, Instagram, or email.

## Public action endpoints

Anyone can call these, including guest customers with no account.

| Method | Path | Purpose |
|---|---|---|
| POST | `cart/quote/` | Price a cart on the server: items, automatic offers, delivery, and total. |
| POST | `checkout/` | Place a guest Cash on Delivery order. Send an `idempotency_key` so a double tap or retry cannot create two orders. |
| POST | `orders/track/` | Track an order. Requires both the order code and the checkout phone number. |
| POST | `orders/recover-code/` | Recover a lost order code. Requires matching name, email, and phone. |

Rules these endpoints must keep:

- Offer maths, delivery, and totals are calculated on the server. Free
  delivery is calculated after offers. Order total = subtotal after
  offers + delivery.
- Offers apply automatically. Buy X Get Y makes the cheapest eligible
  perfume free. Offers never double-discount the same perfume, and bundles
  are excluded from offers.
- Stock is checked in total, including bundle components, before an order
  is accepted. Order creation and stock deduction happen together.
- Egyptian phone numbers are validated; +20 and 0020 formats are accepted
  and normalised.
- Tracking with the phone number alone must reveal nothing. Tracking never
  reveals the customer's street address, name, or email.
- Lost-code recovery reveals only the order code, status, and city or
  governorate, never the street address.

## Signed-in customer endpoints

These need a signed-in customer. Customer authentication (register, login,
forgot password) is being added; until it works end to end, login must not
be faked in the shop.

| Method | Path | Purpose |
|---|---|---|
| GET | `my-orders/` | The signed-in customer's own orders. |
| POST | `my-orders/<code>/cancel/` | Cancel one of the customer's own orders. A delivered order cannot be cancelled. |
| GET / POST / DELETE | `wishlist/` and `wishlist/<id>/` | Read and change the customer's wishlist (standard router routes; confirm exact verbs in code). |
| POST | `reviews/` | Write a review for a delivered order item. The review starts unapproved and needs Admin moderation before it shows. |

Guest cart, wishlist, and past orders also persist in the guest's own
browser without login. That is browser storage, not an API feature.
Clearing browser data or using another device requires the order code plus
phone number, or signing in.

## Admin-only write endpoints

Writes require the matching Django model permission, so employee role
groups are enforced on the API too (Manager/Content can edit catalogue,
Order/Inventory staff cannot; offers are Manager/owner only). A staff
login alone is not enough. Customers must never reach these, and the
Admin link is shown in the shop only to signed-in staff. Lists are
paginated 12/page; `?page_size=` up to 100 is accepted.

| Method | Path | Purpose |
|---|---|---|
| POST / PUT / PATCH / DELETE | `collections/`, `products/`, `bundles/`, `offers/` and their detail routes | Create, edit, and delete catalogue and offer records through the API. |

For launch, day-to-day management is done in the JACKAL Admin dashboard,
not through these endpoints. See `ADMIN-GUIDE.md` and
`EMPLOYEES-AND-ADMINS.md`.

## Where the routes are defined

- `backend/config/urls.py` mounts `admin/` and mounts both `core.urls` and
  `shop.urls` under `api/`.
- `backend/core/urls.py` defines `health/`.
- `backend/shop/urls.py` registers router view sets for `collections`,
  `products`, `bundles`, `offers`, `my-orders`, `wishlist`, and
  `reviews`, plus the explicit paths `settings/`, `cart/quote/`,
  `checkout/`, `orders/track/`, and `orders/recover-code/`.

## Verified

Endpoints, auth (DRF token), permissions, pagination and error shapes
were verified live on 2026-12-15 (backend test suite + end-to-end API
checks: search/filter/sort/pagination, offers quote, checkout,
idempotency, tracking privacy, lost-code, register/login/logout/forgot,
role write enforcement). Health: `GET /api/health/` returns 200 when
the database is reachable, 503 when degraded.
