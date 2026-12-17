# MONTU — Decisions

> Status: draft, 14 December 2026. This file records decisions already
> made, so they are not re-argued or accidentally undone. Estimates are
> marked as estimates. MONTU is the working brand name (DEEP -> ANPU (DEEP already used in Egypt), briefly JACKAL on 2026-12-15, back to ANPU on 2026-12-16, then MONTU (pharaoh style) on 2026-12-17). MONTU is NOT cleared: already used as a perfume product name in Egypt (VYVOIR, Kemet Perfume); proper Egypt Class 3 / handle / domain check still needed before labels, handles or a domain.

## Brand and store basics

- Customers are in Egypt. The site is bilingual English/Arabic, priced in
  Egyptian pounds (EGP / ج.م, Western numerals), and mobile-first. Arabic
  was removed on 12 December 2026, then re-added on 16 December 2026 at
  Youssef instruction ("we will add arabic language but make it well
  designed like any fancy website"), reversing English-only. Full RTL:
  EN|عربي switcher in header/sidebar, persisted
  (localStorage + cookie + `?lang=`), `html lang/dir`, IBM Plex Sans
  Arabic, mirrored layout, no letter-spacing on Arabic. All customer UI
  translated; product/bundle/offer/collection Arabic fields are
  Admin-editable (`*_ar`, migration 0005) with English fallback;
  inspired-by names stay Latin; search works in both languages; Admin
  stays English. Test catalogue Arabic names are مونتو + Arabic
  descriptor (e.g. مونتو عود) and must be replaced with real products.
- Prototype parity audit (16 December 2026): shop re-checked against the
  locked prototype decisions. Fixed: gallery zoom (was missing),
  account icon visible on mobile header (menu/logo/switcher/account/cart
  only, no wishlist icon in header), sidebar "All Products", related
  perfumes by family then gender, bundles banner directly under
  pagination before scent finder (both removed later the same day, see
  MIXI-simple below), Back restores exact scroll after data
  loads, toast never blocks scrolling, larger product bottle art,
  compact cart thumbnails. Everything else audited as passing (see
  commit/report). Delivery fee unchanged: 70 EGP, free over 2,000 EGP
  after offers.
- Brand direction: pharaoh style / old Kemet golden desert (from
  2026-12-17), simple and high quality; logo No.1 seated falcon + tall
  gold spear, same on website and bottle. Cream/charcoal design kept.
  (Earlier direction was "Balanced Botanical Luxury".)
- The green colour scheme was rejected. The store is off-white and cream
  throughout with charcoal text and buttons. Forest Green `#183D32` is no
  longer a primary brand colour. Remaining palette: Warm Ivory `#F3EEDF`,
  Charcoal `#252722`, Muted Sand `#B9A98B`, Earth Brown `#765C43`, Soft
  Stone `#E5DFD1`.
- Colour is by scent family, not by Men's / Women's / Unisex. The Shop by
  mood buttons carry the colours and fill when selected. There is no
  separate scent palette.
- Brand name is open. On 14 December 2026 Youssef said DEEP is already
  used and wants a replacement. The replacement does not need to keep the
  "deep" meaning. Invented names ending in "-ra" were rejected; real words
  (English, Arabic, French, or any language) were requested. Pantheon-style
  names mixing Romanian and Muslim culture were also requested. No name
  has been chosen, so DEEP remains the working name in the site and code
  until he picks one.
- Do not use fake product photography. Do not invent product information,
  descriptions, notes, claims, contact details, reviews, or ratings. Use
  replaceable placeholders until real assets are provided.
- Guiding user experience principle: easy and simple, but heavily
  impressive. Solve crowding by removing or merging, never by adding.
  Youssef likes the design and said to change what he mentions, rather
  than redesigning freely. In testing rounds, show the errors before
  fixing anything, so he can choose what to apply.

## Catalogue and shop

- Launch is 50 millilitre (50ml) bottles only, with no size selector.
  Sizes can be added back in Admin later when Youssef actually has them.
- 12 perfumes per page. Scent finder (3 questions) under pagination.
- Main shop shows perfumes only. Bundles have their own tab and a compact
  banner below the product grid. Bundle cards are compact, in a grid like
  the perfume cards (2 across on phone, 3 on tablet, 4 on PC).
- Navigation: All Products, Bundles, and Collection: Men's, Women's, and
  Unisex, spelled with apostrophes. No standalone Male / Female / Unisex
  entries, because they duplicated Collections. Collection navigation is
  in the sidebar only.
- Unisex products appear in all three collections without database
  duplication.
- Perfumes / Bundles tabs stay in place at the top of the shop, under the
  header and above search, and scroll away naturally. Only the slim menu /
  logo / account / cart header stays pinned. Full-width sidebar on phone,
  400 pixel sidebar on laptop. No guest popup.
- Live search with a clear button, matching DEEP product name and
  inspired-by perfume name. Bundle search also matches bundle contents.
  Search and sort are one slim row at the top.
- Cards: photo, one meta line, name, inspired-by, price, one taller Add
  button. Quote on the perfume page. Stock only when low or gone. Quick
  view is a small eye circle at the photo's bottom-left; wishlist heart is
  a matching circle at the bottom-right.
- Shop buttons jump smoothly to the top of the grid. Back from a product
  page restores the shopper's exact place.
- The Cash on Delivery / Delivery / Track strip, the long bundle
  description text, the tree and botanical hero image, and the
  "Fragrance with depth" wording were removed from the main page to
  simplify mobile use. Tracking remains in the menu and footer.
- Shopify-level user experience is the quality bar (Youssef's choice on
  13 December 2026), while keeping DEEP's locked decisions above. The
  checklist is in
  `workspace/goals/perfume-store-website/files/shopify-level-ux-checklist-rebuild.md`.

## Money: payment, offers, delivery

- Cash on Delivery from day one. Online card payment through Paymob is
  "coming soon", not connected, and must never be faked.
- No coupon codes, ever, under the current decision: no coupon field in
  cart or checkout, no discount line at checkout, no Coupons section in
  Admin.
- Offers apply automatically and are fully customizable from Admin:
  Buy 2 Get 1, Buy 2 Get 2, percentage off at a quantity (for example 30%
  off when buying 2), and flat sales (for example 40% off), plus custom
  numbers. Scope per offer: all perfumes, only selected perfumes, or all
  except selected perfumes. On and off switch, dates, and priority.
- The cheapest eligible perfume is free in Buy X Get Y offers. Offers
  never double-discount the same perfume. Bundles are excluded from
  offers.
- Order total = subtotal after offers + delivery.
- Free delivery is calculated after offers (Youssef's choice on
  12 December 2026). At test prices, Buy 2 Get 1 alone did not unlock free
  delivery.
- Delivery figures are set but unconfirmed: 70 EGP fee, free over
  2,000 EGP, 2–5 business days. The fee must not be changed until Youssef
  chooses the delivery method (self or local Alexandria courier versus
  nationwide courier) and the fee option (keep 70 EGP flat, raise to about
  100 EGP, or zone pricing).
  - Courier check behind that warning (estimate, December 2026, secondary
    summary of Bosta's published small and medium rates, not a signed
    quote; value added tax and Alexandria-origin zoning unconfirmed):
    before tax, Cairo about 97 EGP, Alexandria 102 EGP, Delta and Canal
    110 EGP, Upper Egypt and Red Sea 140 EGP; roughly 111–116 EGP for
    Cairo and Alexandria with 14% tax. Charging 70 EGP with a nationwide
    courier would subsidise about 41–46 EGP per Cairo or Alexandria order.

## Accounts, tracking, and security

- Admin access must not appear to, or be reachable by, customers from the
  public shop. Guests/customers see no Admin link; a staff-only Admin link
  in the sidebar/account page appears only when signed in as staff/superuser
  (Youssef's choice, 15 December 2026). Django Admin still requires its own
  sign-in. (The prototype used five taps on the logo.)
- Order tracking requires both the order code and the checkout phone
  number, never the phone number alone, because anyone entering another
  person's number could otherwise see their order and address.
- Signed-in customers see their orders in their account. Lost-code
  recovery requires matching name, email, and phone, and reveals only the
  code, status, and city or governorate, never the street address.
- A guest's cart and orders persist in the guest's own browser without
  login. Clearing browser data or using another device requires the order
  code plus phone, or signing in.
- Admin can reset a customer's password. The owner cannot demote
  themselves and lock everyone out. Delivered orders cannot be cancelled.
  Stock checks cover bundle plus its own perfume overselling and
  quantities past stock. Phone matching accepts +20 and 0020 formats.
- No Admin account is created unprompted. Youssef creates his own Django
  superuser when ready. A temporary test admin in the prototype is to be
  deleted and does not replace his account.
- Reviews only from delivered orders, moderated in Admin. No fake social
  proof.

## Technology and hosting

- Stack: Next.js, TypeScript, and Tailwind CSS for the front end; Python,
  Django, and Django REST Framework for the backend; PostgreSQL database;
  Docker Compose; Git and GitHub.
- Code lives on Youssef's laptop at `~/deep-website` and on GitHub at
  `Youssef-Ahmed-01/perfume-website`. The Muse prototype cannot be
  published to a public customer link as it is.
- Launch Admin decision (14 December 2026, for speed): Django Admin.
  The custom Next.js Admin dashboard is deferred, not cancelled.
- Hosting is not chosen and nothing is deployed. Recommendation recorded
  13 December 2026: one small Hetzner virtual private server (VPS) with
  Docker Compose, roughly €6–7 per month including backups, plus a domain
  at about $11 per year (estimates). Railway Hobby ($5 per month including
  $5 of usage) is the easier alternative (estimate). Free tiers were
  advised against for a real store.

## Platform cost conclusion (estimates, December 2026)

Full comparison:
`workspace/goals/perfume-store-website/files/platform-cost-comparison-egypt.md`.
All figures below are estimates to confirm at signup. Prices in United
States dollars move with the exchange rate; the comparison used roughly
$1 ≈ 50 EGP and a domain at about $11 per year in all three options.

At 100 orders per month, 1,000 EGP average order, half paid by card and
half Cash on Delivery:

| Platform | Estimated monthly cost |
|---|---:|
| EasyOrders Regular | about 1,770 EGP |
| Custom DEEP (own server) | about 1,875 EGP |
| Shopify Basic (Egypt) | about 4,225 EGP |

How the cost scales, Cash on Delivery only (monthly platform cost):

| Orders per month | EasyOrders | Custom DEEP | Shopify |
|---|---:|---:|---:|
| 100 | about 246 EGP | about 350 EGP | about 1,700 EGP |
| 150 | about 346 EGP | about 350 EGP | about 1,700 EGP |
| 200 | about 446 EGP | about 350 EGP | about 1,700 EGP |
| 500 | about 1,046 EGP | about 350 EGP | about 1,700 EGP |
| 1,000 | about 2,046 EGP | about 350 EGP | about 1,700 EGP |
| 10,000 | about 20,000 EGP | about 1,500 EGP | about 7,500 EGP |

Conclusion:

- Break-even is about 150 orders per month. Below that, EasyOrders is
  cheapest. Above that, custom DEEP is cheapest, and the gap grows,
  because EasyOrders charges about 2 EGP per order ($0.04) and custom DEEP
  has no per-order platform fee (fixed cost about 350 EGP per month at
  these volumes).
- Shopify is never cheapest on cost alone in Egypt: about 1,700 EGP per
  month fixed, plus an extra 2% on card orders, because Shopify Payments
  and Shop Pay are not available in Egypt. Card orders would go through a
  gateway such as Paymob (published rate used: 2.75% + 3 EGP per card
  order, to confirm) plus Shopify's 2%.
- Card fees do not change the EasyOrders versus custom break-even, because
  Paymob charges the same on both.
- At 10,000 orders per month, half by card, the estimates were: custom
  about 154,000 EGP, EasyOrders about 172,500 EGP, Shopify about
  260,000 EGP per month. All Cash on Delivery at 10,000 orders per month:
  custom about 1,500 EGP, Shopify about 7,500 EGP, EasyOrders about
  20,000 EGP per month. The 10,000-order custom and Shopify figures assume
  upgraded hosting and a larger Shopify plan.
- EasyOrders Professional ($100 per month, no per-order fee) only makes
  sense above about 2,500 orders per month. Ignore it at launch.
- Recommendation recorded: EasyOrders only to test sales cheaply; custom
  DEEP on Youssef's own domain as the brand home, owning the code,
  customers, and data with no per-order platform tax, at the cost of
  maintenance being ours. Youssef asked how to create an EasyOrders site
  and was given signup steps, but no EasyOrders site creation was shown.
  The custom rebuild on the laptop is the route now underway.

## Sourcing decisions and warnings

- Earlier perfume-oil sourcing data and prices are not trusted. On
  12 December 2026 Youssef reported a friend said they were old or fake;
  the re-check found the friend partly right. For sourcing, Youssef wants
  only real data, with sources and links, in a table naming the best place
  in Alexandria and in Cairo with prices for both.
- No Egyptian supplier checked has a verifiable per-oil best-seller or
  highest-reviewed ranking. By review trust: Al-Aqsa (Mansheya,
  Alexandria) first, Halim Group (Cairo) second, Harfoush (Desouk) third.
- Recommended first test buy: Al-Aqsa in Mansheya, in front of Zenqa
  El-Setat Mall, smallest quantities they will sell before any kilo order:
  La Brone Baccarat Rouge 540 (code 735692) and La Brone Sauvage (code
  775691). Al-Aqsa publishes no price for either; confirm in person. Old
  Obelaw figures are withdrawn.
- Cairo benchmark (Halim, Attaba; house lists dated 20 September 2026,
  read live 12 December 2026; confirm on WhatsApp before paying): Sauvage
  from 2,800 EGP per 1 kilogram list; Baccarat Rouge from 3,300 EGP per
  1 kilogram list, with other houses higher. A different house or code is
  a different oil, so these are negotiating ranges, not like-for-like
  prices for Al-Aqsa's La Brone codes. No order was placed.
- Checklist benchmarks recorded 13 December 2026: Chemix 187 EGP per
  1 litre and Elbana 30 EGP per set. No order was placed. Re-confirm
  before buying, like all sourcing prices.

## Open decisions (not decided yet)

1. Final brand name.
2. Delivery method and fee (see above). Do not change the 70 EGP fee
   until Youssef chooses.
3. Hosting choice and domain name.
4. Real products, prices, photos, notes, and stock.
5. Real WhatsApp number, Instagram, contact email, and working hours.
6. Paymob connection, when card payment is wanted.
7. Youssef's phone verdict on the rebuilt shop: easy and simple, Back
   restores his place, cards feel right, and visual parity with the
   approved prototype.

## MIXI-simple build (approved 2026-12-16, "build it simple like MIXI")

Youssef approved all removals R1-R13; wishlist heart and card Add kept.
Removed: quick-view eye/sheet, scent finder block (git-reversible),
purple bundles banner, sidebar "Save up to" pill + its fetch,
"Showing x-y" line (plain count now), mood chip + Bundles count,
"card payment coming soon" text + disabled checkout radio (Paymob
documented only, never faked/shown), /cart page (redirects to shop
with cart drawer open; drawer is the only cart), empty Reviews
section (shows only with real reviews), card gender/50ml meta and
duplicate discount signals (family-only meta, one signal; bundle
saving pill only), repeated COD/delivery/50ml mentions (COD:
product + checkout + footer; delivery fee: quote/checkout + product
trust line; 50ml: product meta + contact answer), sidebar cart
icon/language row/logo repeat, footer placeholder sentence + third
language switcher (header + sidebar remain), sticky-bar name
(price + Add only).
Also: slimmer shop control stack, compact hero + "Featured perfumes"
(Admin sort order, truthful label, no best-seller claims) + 3
collection tiles (Men's/Women's/Unisex) on the home view, photo
first on mobile with one gallery, two-line trust box, drawer =
progress + total + Checkout, checkout lines read-only, adding opens
the drawer everywhere (toast only wishlist/remove-undo), sidebar
rows 50px, footer half height, fewer type sizes/kickers, two radii
(pill + 24px), four button heights, named offer/danger/bundle
colours in tailwind config, cleaner bottle label (no printed
name/50ml), capped pagination. Desktop stays sidebar-only nav.
Unchanged: EN|AR RTL + Arabic search, cream/charcoal, mood colours,
predictive/typo/recent search, tabs scroll away, 12/page, 50ml only,
automatic offers/no coupons, COD, delivery 70/free over 2,000 after
offers, Back restore, tracking code+phone, staff-only Admin.
