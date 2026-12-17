# MONTU Admin Guide — running your store without code

This is the complete manual for the MONTU Admin dashboard. Everything here
is done in the browser. You never need to edit code to run the store.

- **Shop (customers):** http://localhost:3000 on the laptop
  (phone on the same Wi-Fi: http://192.168.1.10:3000)
- **Admin (you):** http://localhost:8000/admin/
  When you are signed in to the shop as staff, an **Admin** button also
  appears in the shop menu and on your account page. Guests and customers
  never see it.
- **Employees and roles:** see [EMPLOYEES-AND-ADMINS.md](EMPLOYEES-AND-ADMINS.md)
- **Putting the store online:** see [DEPLOYMENT.md](DEPLOYMENT.md)

![Admin dashboard](assets/admin-dashboard.png)

---

## 1. Rules that protect you (read once)

1. **Cash on Delivery is the only live payment.** Card payment (Paymob)
   is not connected and is not shown to shoppers (removed from the
   shop 2026-12-16, MIXI-simple). The shop never pretends a card
   payment worked, and Admin will not let you switch card payment on
   until it is really connected.
2. **There are no coupon codes.** Discounts are *offers* that apply
   automatically in the cart. That is deliberate and simpler for customers.
3. **Delivery is currently 70 EGP, free over 2,000 EGP after offers.**
   These figures are **not final** — they wait for your courier decision.
   Do not promise them to customers until you confirm the real price.
4. **Never invent product facts.** No fake photos, notes, reviews or
   contact details. Empty is better than wrong: the shop hides contact
   details until real ones are entered, and shows placeholder bottle art
   until real photos exist.
5. **The catalogue is still TEST data** (20 test perfumes, 3 test
   bundles). Replace names, prices, notes and photos with the real ones
   before launch. The dashboard reminds you while test items remain.
6. **Tracking privacy:** customers track with order code **plus** phone
   number. Never ask a customer to share their order code publicly, and
   never read an address out to someone who only knows a phone number.
7. **Your owner login is yours alone.** Employees get their own logins
   with limited roles. See the employees guide.

---

## 2. Start and stop the store on the laptop

Open a terminal in the project folder:

```bash
cd ~/deep-website
docker compose up -d        # start shop + admin + database
docker compose ps           # check everything is "Up"
docker compose logs -f      # watch logs (Ctrl+C stops watching, not the store)
docker compose down         # stop (data is kept)
```

- Shop: http://localhost:3000 · Admin: http://localhost:8000/admin/
- If Docker says "permission denied", log out and back in once (your user
  was added to the docker group), or run `newgrp docker` in that terminal.
- After code changes: `docker compose up -d --build`.

---

## 3. Sign in to Admin

1. Go to http://localhost:8000/admin/
2. Username `youssef` (the owner account you created) + your password.
3. You land on the dashboard (below). Use **Log out** (top right) on any
   computer that is not yours.

Forgot the owner password? See Troubleshooting (§13). Employees ask you
to reset theirs — never share yours.

---

## 4. The dashboard (Admin home)

The home page is cards, not a technical list. You only see cards your
role can use:

| Card | What it tells you | Buttons |
|---|---|---|
| **Orders** | Pending count (big number), to-ship, orders today, EGP today, latest 5 orders | Confirm pending orders · All orders |
| **Stock** | How many perfumes have 3 or fewer bottles, listed by name | Update stock & prices |
| **Perfumes & bundles** | Live perfumes, bundles | Add a perfume · All perfumes · Bundles · Collections |
| **Offers** | How many offers are live | One-click presets (Buy 2 Get 1, etc.) · All offers |
| **Customers & reviews** | Customer accounts, reviews waiting | Customers · Approve reviews |
| **Store settings** | Delivery figures + payment status | Delivery, contact & announcement |
| **Team** (owner only) | Employees and roles | Add an employee · All users · Role groups |

Warnings appear at the top when something needs you before launch
(missing contact details, test catalogue). **Advanced** at the bottom
(searches with no results, stock history, audit log, saved addresses,
wishlists) is technical — you rarely need it, and employees mostly
cannot see it. There is no technical sidebar: the dashboard cards are
the menu, and **Home** (top left) always brings you back to them.
"Searches with no results" shows what shoppers typed and did not find —
useful when deciding which inspired-by names to add.

Every list page works the same way: **search box** at the top, **filters**
on the right, tick boxes on the left for bulk actions, and some columns
you can **edit directly in the list** (then press Save at the bottom).

---

## 5. Perfumes (products)

### Add a perfume

Dashboard → **Add a perfume**, then fill in:

- **Name** — what customers see, e.g. `Montu Rose`. The slug (web address)
  fills itself in; leave it.
- **Inspired by** — the perfume it is inspired by. Customers can search
  by this name in the shop, so spell it the way they would type it.
- **Quote** — one short line shown on the product page (optional).
- **Arabic (العربية) section** — what Arabic shoppers see: **Name (ar)**
  e.g. `مونتو عود` (brand in Arabic مونتو, descriptor in Arabic), quote,
  description and top/heart/base notes in Arabic. Inspired-by stays in
  Latin letters in both languages. Empty Arabic fields fall back to
  English, so fill them for every real perfume before launch. Arabic
  names are searchable in the shop (typing عود finds Montu Oud).
- **Description & notes** — plain language first, then top/heart/base
  notes. Only true notes for the real perfume.
- **Gender / Scent family** — Men's, Women's or Unisex. Unisex
  automatically appears in all three collections. The shop colour comes
  from the scent family (floral = dusty rose, oud/woody = brown+gold,
  warm & sweet = caramel, fresh = sage, musk/clean = ivory,
  spice = bronze, night = plum). You do not pick colours.
- **Collections** — normally matches the gender; unisex is handled for you.
- **Sort order** — lower number = earlier in the shop ("Featured").
- **Active** — ticked = visible in the shop. Untick to hide a perfume
  without deleting it (use this instead of delete for anything that has
  ever been ordered).
- **Is test** — ticked for test catalogue items. Untick only for real
  products. The dashboard warning counts these.
- **Photos** — paste `https://` photo links: bottle, notes, box.
  Empty shows the MONTU placeholder bottle art. Real photos must be one
  consistent template (same cap, label size, background) before launch.

At the bottom, **Size, price & stock** (the "variant"):

- **SKU** — your stock code, unique, e.g. `MONTU-ROSE-50`.
- **Size ml** — launch is **50ml only**. One row per perfume.
- **Price** — EGP. **Compare-at price** — optional old price shown
  crossed out; it must be higher than the price.
- **Stock** — bottles you physically have. Orders reduce it
  automatically; cancellations put it back automatically.
- **Active** — untick to stop selling this size.

Press **Save**. Then open the shop and check the perfume looks right on
your phone before you tell anyone.

### Edit prices and stock quickly

Dashboard → **Update stock & prices**. Price, stock and Active are
editable right in the list. Change the numbers, press **Save**.
The same works for sort order/Active in **All perfumes**.

### Sold out and low stock

Stock 0 shows "Sold out" and disables Add. Stock 1–3 shows
"Only X left". The dashboard Stock card lists everything at 3 or fewer.

### Delete vs hide

Deleting a perfume also deletes its variants. Prefer **untick Active**.
Only delete test items and mistakes that were never ordered.

---

## 6. Collections

Men's / Women's / Unisex. You should not need new collections at launch.
**Collections** in Admin lets you rename, reorder (sort order) or hide
one. Remember unisex perfumes appear in all three automatically — never
duplicate a perfume to put it in two collections.

---

## 7. Bundles

A bundle is a set of perfumes sold together for one price.

Dashboard → **Bundles** → **Add bundle** (fill **Name (ar)** and
**Description (ar)** too, e.g. `MONTU مجموعة الاكتشاف`):

- **Name, description, price (EGP)** — price is what the customer pays
  for the set, normally less than buying separately. Admin shows
  "Bought separately", the **saving**, and **available quantity**
  (limited by the perfume inside with the least stock — bundles have no
  separate stock to manage).
- **Perfumes inside this bundle** — add each perfume (variant) and
  quantity, usually 1 each.
- **Photo** — real set photo link, or empty for placeholder art.
- **Active / Is test** — same meaning as perfumes.

Good to know:

- Bundle orders deduct every component from stock atomically — if one
  perfume is short, the whole order is refused, never half-sold.
- **Offers never discount bundles.** The bundle price is already the deal.
- Bundle saving pills are calculated from your real
  bundle prices, so they are always honest.

---

## 8. Offers (automatic discounts)

No coupon codes, ever. An offer applies by itself in the cart and at
checkout when its conditions are met. The cheapest eligible perfume is
the free one, one perfume is never discounted twice, and free delivery
is calculated **after** offers.

### Create an offer safely (the 2-minute routine)

1. Dashboard → Offers card → click a preset, e.g. **Buy 2 Get 1 free**.
   The form is pre-filled and **switched off**.
2. Check the numbers and scope (below). Press **Save** (still off).
3. In the shop, add perfumes to the cart and confirm the discount and
   total match your hand calculation.
4. Back in Admin → **All offers** → tick **Active** in the list → Save.
   Now it is live. Untick Active to stop it instantly.

### The three offer types

| You want | Type | Numbers |
|---|---|---|
| Buy 2 Get 1 free | Buy X Get Y free | buy 2, get 1 |
| Buy 2 Get 2 free | Buy X Get Y free | buy 2, get 2 |
| 30% off when buying 2 | Percent off at quantity | buy 2, percent 30 |
| Flat 40% sale | Flat percent sale | percent 40 |

Any numbers work: Buy 3 Get 1, 25% at 3, flat 15%, and so on.

### Scope — which perfumes

- **All perfumes** — everything (bundles still excluded).
- **Only selected perfumes** — pick them in the list.
- **All except selected** — everything *except* the picked ones. Use
  this to keep specific perfumes (e.g. a new launch) out of a sale.

### Dates and priority

- **Starts/ends** are optional. Outside the dates the offer does nothing
  even if Active is ticked.
- **Priority**: lower runs first. If two offers could discount the same
  perfume, the first one wins and the second skips that perfume.
  Example: flat 40% (priority 1) + Buy 2 Get 1 (priority 2) on 3
  perfumes gives 40% off — not both.
- The cart shows hints like "Add 1 more eligible perfume(s) for
  Buy 2 Get 1" so customers can complete an offer.

### Worked example (check your maths like this)

Buy 2 Get 1 live; cart = 850 + 900 + 950 EGP perfumes.
Cheapest (850) is free → subtotal after offers 1,850 → under the 2,000
free-delivery threshold, so delivery 70 → **total 1,920 EGP**.

---

## 9. Orders (your daily work)

![Orders list](assets/admin-orders.png)

### The order lifecycle

`Pending → Confirmed → Processing → Shipped → Delivered`
(plus `Cancelled`, `Return requested → Returned`)

1. **Pending** — new order. Phone/WhatsApp the customer to confirm the
   address and Cash on Delivery total.
2. **Confirmed** — customer confirmed. Tick orders in the list and use
   the action **Mark confirmed**, or change Status in the list and Save.
3. **Processing** — you are packing it.
4. **Shipped** — handed to the courier (**Mark shipped**).
5. **Delivered** — courier delivered and collected the cash
   (**Mark delivered** also marks payment as Paid/collected).

Rules Admin enforces for you:

- Orders only move forward through sensible steps. You cannot jump
  Pending → Delivered, and a delivered order cannot be cancelled.
- **Cancelling restores stock automatically, exactly once** — whether
  you use the Cancel action, the status dropdown in the list, or the
  order page. Shipped orders cannot be cancelled; use a return instead.
- **Return requested** (from Shipped/Delivered) → when the perfume is
  physically back, **Returned** puts stock back.
- Money fields (subtotal, discount, delivery, total) cannot be edited.
  They are the snapshot of what the customer agreed to pay.
- Orders cannot be created or (except by you, the owner) deleted in
  Admin. They come from checkout so stock and totals are always right.

### Finding orders

Search by order code (`MONTU-XXXXXX`), customer name, phone or email.
Filter by status/payment/governorate, or use the date links.
Click an order to see items, address, delivery instructions and to add
**internal notes** (customers never see these).

### Export to Excel

Tick orders → action **Export selected orders to CSV**. The file
contains customer phone/address — treat it as private, never share it
in group chats.

### What customers see

- Confirmation page with the order code (also saved on their device).
- Tracking needs code + phone; it shows status, city and total — never
  the street address.
- Signed-in customers see their orders under Account.
- Lost code recovery needs name + email + phone and reveals only
  code/status/city.
- Order confirmation email is sent **only after real email (SMTP) is
  configured**; until then it is printed to the server log, not delivered
  (see DEPLOYMENT.md).

---

## 10. Customers and reviews

- **Customers** lists shopper accounts (name, email, phone). You and
  your employees are not listed there — people with Admin logins are
  under **Team → All users**. Guest orders are not accounts; find those
  under Orders.
- **Reviews** only come from delivered orders — nobody can invent one,
  and you cannot add one in Admin. New reviews wait unapproved:
  dashboard → **Approve reviews**, read, tick **Approved** (or use the
  approve action). Only approved reviews show on the product page.
  Hide a review by unticking Approved instead of deleting it.

---

## 11. Store settings

Dashboard → **Delivery, contact & announcement** (one page):

- **Delivery fee / free-delivery threshold / estimate** — currently
  70 EGP / 2,000 EGP / 2–5 business days, **not final**. Change them here
  when the courier decision is made; the shop updates everywhere.
  Free delivery is always calculated after offers.
- **Contact email / phone / WhatsApp / Instagram** — enter the real
  details before launch. Until then leave empty; the shop honestly says
  contact details are being set up. WhatsApp format: full international
  number, e.g. `+20 1xx xxx xxxx` (the shop builds the wa.me link).
  Instagram: `@handle` or full profile link.
- **Announcement** — optional one line at the top of the shop
  (e.g. a real live offer). Empty = no bar. Keep it one line on phones.
  Fill **Announcement (ar)** as well, or Arabic shoppers see the English
  text. Same for **Delivery estimate (ar)** (e.g. `2–5 أيام عمل`) and an
  offer's **Name (ar)** (e.g. `اشترِ 2 واحصل على 1 مجانًا`).
- **Card payment** — stays **off**. Admin refuses to switch it on until
  Paymob is really connected, so the shop can never fake a card payment.

---

## 12. Common mistakes (and the fix)

| Mistake | Fix |
|---|---|
| Offer live but discount looks wrong | Untick Active first, then check type/numbers/scope and re-test in the cart with hand maths (§8). |
| Perfume not in shop | Active ticked on perfume **and** its variant? Stock above 0? Search the exact name. |
| Price changed but cart shows old price | Cart prices are re-quoted from the server; refresh the shop page. Saved cart names/prices on a customer's phone update at quote/checkout — the server total is the truth. |
| Edited stock to the wrong number | Just set the correct physical count in Update stock & prices. Stock history (Advanced) shows order/cancel movements. |
| Cancelled the wrong order | Stock already went back. The customer must order again; you cannot un-cancel. Phone them and explain. |
| Marked delivered too early | Payment shows Paid. There is no backwards step; add an internal note and handle the cash carefully. Prevention: confirm with the courier first. |
| Deleted a perfume that had orders | Order history keeps its snapshot (name/price), so past orders stay readable. Re-add the perfume if it should sell again. |
| Employee cannot see a section | That is their role working. Check EMPLOYEES-AND-ADMINS.md before widening access. |

---

## 13. Troubleshooting

### Admin page looks plain/unstyled (no colours, plain links)

Static files are not being served. Rebuild/restart:

```bash
cd ~/deep-website
docker compose up -d --build
```

Then hard-refresh the Admin page (Ctrl+Shift+R). This was fixed by
serving Admin CSS through WhiteNoise; a rebuild re-collects it.

### Shop sign-in says "Failed to fetch" (Brave browser)

Brave Shields can block the shop (port 3000) calling the backend
(port 8000) on localhost. Click the Brave Shields (lion) icon in the
address bar and turn Shields **down for localhost**, or use
`http://127.0.0.1:3000` consistently for both shop and Admin.
Customers on the real domain will not hit this.

### Docker permission denied

Log out/in once, or `newgrp docker`. Do not use `sudo docker` as a habit.

### Forgot the owner (Admin) password

On the laptop terminal (you type the new password yourself; nobody else
should ever know it):

```bash
cd ~/deep-website
docker compose exec backend python manage.py changepassword youssef
```

Employee forgot theirs: Admin → Users → their name → password change
link, or the same command with their username. See the employees guide.

### Shop loads but no perfumes / "Could not reach the store"

```bash
docker compose ps          # backend must be Up
docker compose logs backend --tail=50
curl http://localhost:8000/api/health/
```

Healthy answer: `{"status":"ok","database":true,...}`.

### Something else broke after an update

```bash
docker compose logs -f --tail=100
docker compose exec backend python manage.py test   # 60+ checks, ~30s
```

If tests fail, do not deploy. Note the failing test name when asking
for help — it points at the broken rule.
