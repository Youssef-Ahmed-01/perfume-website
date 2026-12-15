# ANPU — Admin Guide

> For Youssef. Plain steps for running the store in Django Admin.
> Status: draft, 14 December 2026. ANPU is the brand name (renamed from DEEP on 2026-12-15);
> the final name has not been chosen yet.
>
> Decision for launch: use Django Admin. The custom Next.js Admin
> dashboard is deferred for speed, not cancelled.

## Important rules first

- Admin is private. It must never appear to, or be reachable by, customers
  from the public shop. Guests and normal customers see no Admin link.
  If you sign in on the shop with your admin account (your email and Admin
  password), an "Admin" link appears in the menu sidebar and an
  "Open Admin" button on your account page, visible only to staff. Keep it that
  way.
- Your Admin account is the superuser you created yourself on the laptop.
  You typed the password yourself in your Terminal; never send it in chat.
- Do not invent product information, descriptions, notes, claims, contact
  details, or photos. Empty and honest is better than fake. Replace test
  data with real data before launch.
- There are no coupon codes in ANPU. Offers apply automatically. Do not
  look for a Coupons section; there is none, by design.
- Card payment through Paymob is not connected. Cash on Delivery is the
  only live payment method. Do not tell customers card payment works until
  it is really connected and tested.

## Start the store on the laptop

From the repository README:

```bash
cd ~/deep-website
cp .env.example .env   # local development defaults only, first time only
docker compose up -d --build
```

Then open:

- Shop: `http://localhost:3000`
- Admin: `http://localhost:8000/admin/`
- Backend health check: `http://localhost:8000/api/health/`

To load the test catalogue (20 test perfumes and 3 test bundles, test data
only):

```bash
docker compose run --rm backend python manage.py seed_test_catalogue
```

Do not seed test data into a live store. Test names, prices, and images
must be replaced with real products, prices, and photos before launch.

To run the backend tests:

```bash
docker compose run --rm backend python manage.py test shop core
```

## Create your Admin account (first time only)

Run this on the laptop, in the project folder:

```bash
cd ~/deep-website
docker compose run --rm backend python manage.py createsuperuser
```

Django will ask for a username, an email address, and a password. Type the
password yourself. It will not show on screen while you type; that is
normal.

Notes:

- Use an email address you control. Your Gmail plan was recorded earlier;
  create the account when you say you are ready, not before.
- A temporary test admin existed in the old Muse prototype only. It is to
  be deleted and does not replace your own account.
- The last owner cannot be demoted, so you cannot accidentally lock
  everyone out. Still, be careful when editing users and roles.
- After creating the account, sign in at `http://localhost:8000/admin/`
  and check you can see Products, Bundles, Offers, Orders, and Store
  Settings.

## Add a perfume (product plus variant)

A perfume needs two records: the product (the story) and a variant (the
thing that is sold: size, price, stock). Launch is 50ml only, so each
perfume has one variant.

1. In Admin, open Products and choose Add product.
2. Fill in the real details only:
   - Name (the ANPU product name; update later if the brand name changes).
   - Inspired-by perfume name, if you use one.
   - Gender collection: Men's, Women's, or Unisex. A Unisex perfume
     appears in all three collections automatically. Do not create three
     copies.
   - Scent family. This controls the Shop by mood colour. Colour is by
     scent family, not by Men's / Women's / Unisex.
   - Quote, plain-language description, and notes (top, heart, base) —
     only what is true and tested. Do not invent longevity or strength
     claims.
   - Images: bottle, notes flat-lay, and box-in-hand for scale, when you
     have real photos. Keep one consistent template: same cap, label,
     scale, and background for every perfume. Until then, placeholders
     stay marked as test.
   - Active: on only when the perfume is ready to sell. Test products stay
     marked as test (`is_test`) and must not go live.
3. Save the product.
4. Open Product Variants and choose Add product variant.
5. Fill in:
   - Product: the perfume you just created.
   - Stock keeping unit (SKU): your own short code for this bottle.
   - Size: 50 (millilitres) for launch.
   - Price in Egyptian pounds (EGP).
   - Compare-at price only if there is a real higher price to compare
     against. Never invent a fake "was" price.
   - Stock: the real number of bottles you have.
   - Active: on.
6. Save, then check the shop: the perfume shows in the Perfumes tab, in
   the right collections, with the right mood colour, price, and Add
   button. Search for it by its DEEP name and by its inspired-by name.
   Both should find it.

Stock shown to customers: only when low or gone. Sold out must be clear,
with Add disabled honestly.

## Add a bundle

A bundle is made of existing perfume variants. How many bundles can be
sold is worked out from component stock, so you do not set bundle stock by
hand.

1. Make sure every perfume in the bundle already exists as a product with
   an active variant and real stock.
2. In Admin, open Bundles and choose Add bundle.
3. Fill in the bundle name, description (short and honest), price in EGP,
   and image when you have a real one.
4. Add the bundle items: each component variant and its quantity.
5. Check the saving shown against buying the perfumes separately. The
   prototype banner said "saving up to 650 EGP"; that number must match
   your real prices before launch, or the wording must change.
6. Set Active on only when ready. Test bundles stay marked as test.
7. Check the shop: the bundle appears in the Bundles tab (not mixed into
   Perfumes), bundle search finds it by its own name and by a perfume
   inside it, and adding the bundle plus its own perfume cannot oversell
   stock.

Remember: offers do not apply to bundles. Bundles are excluded from
automatic offers by design.

## Add an offer

Offers apply automatically. The customer types no code. No offer is live
yet; creating and testing a first offer end to end is still on the list.

1. In Admin, open Offers and choose Add offer.
2. Give it a clear name, for example "Buy 2 Get 1" or "40% sale".
3. Choose the offer type:
   - Buy X Get Y, for example Buy 2 Get 1 or Buy 2 Get 2. The cheapest
     eligible perfume is free.
   - Percentage off at a quantity, for example 30% off when buying
     2 perfumes.
   - Flat percentage sale, for example a straight 40% off.
4. Choose the scope:
   - All perfumes.
   - Only selected perfumes.
   - All except selected perfumes. Use this to set specific perfumes out
     of a sale.
5. Set the numbers for the offer type, the start and end dates, and the
   priority. If two offers could apply, priority decides the order. One
   perfume is never double-discounted.
6. Set Active on to make it live. Set Active off to stop it.
7. Test it in the shop before telling anyone: add perfumes to the cart,
   check the cheapest eligible perfume is free (for Buy X Get Y), check
   excluded perfumes are not discounted, check bundles are not discounted,
   and check free delivery is calculated after the offer. The order total
   must match a hand calculation.

Important delivery note: free delivery is calculated after offers. At the
test prices, Buy 2 Get 1 by itself did not unlock free delivery. Check
this again with real prices before advertising either offer.

## Process orders

1. In Admin, open Orders. Search by order code, customer name, or phone
   number.
2. Open the order and check: items and quantities, bundle contents, offer
   savings, delivery fee, total, customer name, phone number, governorate,
   city or area, and address.
3. Confirm the order with the customer if that is your process, for
   example by phone or WhatsApp once your real number is set. Cash on
   Delivery means the customer pays cash to the courier on arrival, so a
   confirmation step helps avoid fake or mistaken orders.
4. Update the order status as it moves: for example confirmed, shipped,
   delivered. Keep payment status separate from order status. Mark payment
   as paid only when the cash is actually collected and returned to you.
5. If an order is cancelled, cancel it in Admin so stock is restored.
   A delivered order cannot be cancelled.
6. If a customer asks to cancel or return, follow your published policy
   and record what happened on the order. Do not delete orders to hide
   mistakes; the history matters for stock and money.
7. Watch low-stock alerts and the Inventory Movements list if stock looks
   wrong. Stock changes from orders, cancellations, and manual edits
   should all be traceable.

Customer-facing rules to remember when helping a customer:

- Tracking needs both the order code and the checkout phone number. Never
  give order details to someone who only has a phone number.
- Lost-code recovery needs matching name, email, and phone, and reveals
  only the code, status, and city or governorate, never the street
  address.
- A guest's past orders show in the guest's own browser. On a new device,
  the customer needs the order code plus phone, or sign-in.

## Reviews

- Only customers with a delivered order can review.
- New reviews start unapproved. In Admin, open Reviews, read each one, and
  approve only real, acceptable reviews.
- Never invent reviews, ratings, or review counts. Star ratings on cards
  come only from real delivered-order reviews.

## Store settings

In Admin, open Store Settings. This is where delivery and contact details
live, so they can be changed without editing code.

- Delivery fee: currently 70 EGP. This figure is unconfirmed. Do not
  change it until you have chosen the delivery method and fee option (see
  `DECISIONS.md`). A nationwide courier may cost more than 70 EGP per
  order, so charging 70 EGP could mean you pay the difference.
- Free delivery threshold: currently free over 2,000 EGP, calculated after
  offers. Confirm this with real prices.
- Delivery estimate: currently 2–5 business days. Only promise what your
  delivery method can really do.
- Contact details: real WhatsApp number, Instagram, and contact email are
  still empty. Add your real details here before launch. Until then, the
  Contact page says honestly that details are not set. Never invent them.
- After changing settings, check the shop, cart, and checkout: delivery
  fee, free-delivery progress bar, totals, footer, sidebar, and Contact
  page must all agree.

## Collections

Collections are Men's, Women's, and Unisex, spelled with apostrophes.
Keep navigation as All Products, Bundles, and Collection: Men's, Women's,
Unisex. Do not add standalone Male / Female / Unisex entries; they
duplicate Collections and were removed for that reason.

## Before you call anything "done"

- Check it on your phone, one-handed, in sunlight, on mobile data if
  possible.
- Check the first phone screen shows perfumes with prices and Add buttons
  without scrolling past controls.
- Check nothing overlaps, no text is cut off, and the page does not scroll
  sideways.
- Check Back from a perfume returns to the exact place in the shop.
- Place a test Cash on Delivery order, track it with code plus phone,
  confirm a wrong phone reveals nothing, then clean the test order up.

## Troubleshooting

### Admin page looks plain / unstyled (no colours, plain links)
That means Django Admin static files (CSS) are not being served. Fixed
2026-12-15: WhiteNoise now serves `/static/` under gunicorn, and
`collectstatic` runs in the Docker build and on container start. If it
ever looks plain again, hard-refresh (Ctrl+Shift+R), then check
`curl -I http://localhost:8000/static/admin/css/base.css` returns
`200` with `text/css`. Rebuild with `docker compose up -d --build backend`
if it does not.

### Shop sign-in says "Failed to fetch" (Brave)
The shop (port 3000) talks to the backend (port 8000). Verified
2026-12-15: login works from both `http://localhost:3000` and
`http://127.0.0.1:3000` origins, and Brave headless loads shop products
from the backend. If your normal Brave window still says "Failed to
fetch", the request is being blocked in that browser profile before it
reaches the backend. Try, in order:
1. Open `http://localhost:3000/account` exactly (not an old tab) and
   hard-refresh with Ctrl+Shift+R.
2. Click the Brave Shields (lion) icon in the address bar for
   `localhost:3000` and turn Shields down for this site, then retry.
   Shields can block local cross-port requests in some profiles.
3. Check `http://localhost:8000/api/health/` opens in the same browser.
   If that fails too, the backend is down: `docker compose up -d`.
Do not mix addresses: use `localhost` for both shop and Admin, or
`127.0.0.1` for both. Both are allowed, but consistency avoids confusion.
