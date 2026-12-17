# MONTU — Launch Checklist

> Status: draft, 14 December 2026. Nothing here is launched yet.
> Brand history: DEEP -> ANPU (DEEP already used in Egypt), briefly JACKAL on 2026-12-15, back to ANPU on 2026-12-16, then MONTU (pharaoh style) on 2026-12-17 at Youssef's instruction.
> **MONTU is not cleared:** a quick check on 2026-12-17 found MONTU already
> used as a perfume product name in Egypt by VYVOIR and Kemet Perfume.
> Handle/domain examples (@montufragrances, montufragrances.com) are
> examples only — not claimed or bought. Do not print labels, claim
> handles or buy a domain until a proper Egypt Class 3 / handle / domain
> check is done.
> Checkboxes are empty on purpose: tick them only when really done and
> checked, not when planned.

## Decisions Youssef must make

- [ ] MONTU clearance: proper Egypt Class 3 trademark check
  (ITDA/attorney) — name already used in Egypt (VYVOIR, Kemet) — plus
  handle/domain checks, before claiming anything or buying a domain.
  The website says MONTU, but the name is not officially cleared, claimed,
  or bought yet. Decide before printing labels or buying a domain.
- [ ] Delivery method: self or local Alexandria courier, versus a
  nationwide courier such as Bosta or Mylerz.
- [ ] Delivery fee: keep 70 EGP flat, raise to about 100 EGP flat, or use
  zone pricing. Current setting is 70 EGP, free over 2,000 EGP after
  offers, 2–5 business days. All three figures are unconfirmed. Do not
  change the fee until this choice is made.
  - Why it matters (estimate, December 2026, secondary summary of Bosta's
    published small and medium rates, not a signed quote): before value
    added tax (VAT), about Cairo 97 EGP, Alexandria 102 EGP, Delta and
    Canal 110 EGP, Upper Egypt and Red Sea 140 EGP; roughly 111–116 EGP
    for Cairo and Alexandria with 14% VAT. Charging 70 EGP with a
    nationwide courier would subsidise about 41–46 EGP per Cairo or
    Alexandria order. Confirm real courier prices, VAT, and
    Alexandria-origin zoning before deciding.
- [ ] Hosting: one small Hetzner virtual private server (VPS) with Docker
  Compose, roughly €6–7 per month including backups (estimate), or Railway
  Hobby at $5 per month including $5 of usage (estimate, easier). Free
  tiers were advised against for a real store. No purchase made.
- [ ] Domain name, about $11 per year (estimate). A domain alone still
  needs hosting.
- [ ] Real product list: which perfumes, real prices, real stock, real
  notes and descriptions — in English AND Arabic (Admin `*_ar` fields).
  The current 20 perfumes and 3 bundles are test data only, including
  their Arabic names/descriptions/notes.
- [ ] Arabic check on a real phone (added 2026-12-16): switch EN|عربي,
  shop/product/cart/checkout/tracking fully Arabic RTL, no English
  leftovers, Arabic search finds perfumes, announcement + delivery
  estimate filled in both languages in Store Settings.
- [ ] Real contact details: WhatsApp number, Instagram, contact email, and
  working hours. Currently empty in Admin Settings. Never invent them.
- [ ] Paymob: connect online card payment only when the account and
  credentials are ready. Until then Cash on Delivery is the only
  live payment method and card payment is not shown to shoppers
  (MIXI-simple, 2026-12-16). Published Paymob rate used in
  cost estimates was 2.75% + 3 EGP per card order; confirm the contracted
  rate before launch.

## Build must be finished and approved

- [ ] Visual parity recovery: Youssef said the rebuilt shop's visual parity
  with the approved prototype failed. The recovery fix must be checked and
  approved by Youssef on his phone. Do not call the design done before
  that.
- [ ] Customer accounts work end to end: register, login, forgot password.
  Login must not be faked. A working forgot-password flow must not point
  to a contact page with no contact details.
- [ ] Django Admin is the launch Admin (custom Next.js dashboard deferred
  for speed). Youssef creates his own superuser account on the laptop:
  `docker compose run --rm backend python manage.py createsuperuser`.
  Password typed by Youssef only, never sent in chat.
- [ ] First offer created in Admin and tested end to end (Buy 2 Get 1 or
  similar): cheapest eligible perfume free, excluded perfumes not
  discounted, bundles excluded, no double discount, free delivery after
  offers, total matches a hand calculation.
- [ ] Backend tests pass. Step 3 reported 28 tests passing; re-run before
  launch: `docker compose run --rm backend python manage.py test shop core`.
- [ ] All changes committed and pushed to GitHub
  (`Youssef-Ahmed-01/perfume-website`).

## Catalogue must be real

- [ ] All 20 test perfumes and 3 test bundles replaced with real products,
  prices, and stock, or removed. No test product marked `is_test` is live.
- [ ] Real product photos: one consistent bottle template (same cap, label,
  scale, background) for every perfume; bottle, notes flat-lay, and
  box-in-hand images per perfume. Shared template images are not a
  substitute for real per-perfume photos at launch.
- [ ] Bundle-trio and collection-header images added, or consciously
  dropped without leaving broken gaps. These were not added in the
  prototype.
- [ ] Product descriptions, notes, quotes, and inspired-by names checked
  for truth. No invented claims about longevity or strength.
- [ ] Bundle saving wording matches real prices. The prototype banner said
  "saving up to 650 EGP"; keep it only if real bundles really save that.
- [ ] Search placeholder does not cut off. It still cut off to
  "Search perfume" in the prototype.
- [ ] Perfumes and Bundles counts stay honest under filtering, and the
  added-to-cart message does not cover the sticky buy bar. Both were
  flagged on 12 December 2026 and were not named in later reported fixes,
  so re-check them in the rebuild.

## Shop checks (real phone, sunlight, mobile data, one hand)

- [ ] First phone screen shows perfumes, prices, and Add buttons without
  scrolling past controls.
- [ ] Nothing overlaps, no text is truncated, no sideways page scroll at
  phone widths. Quick view eye circle bottom-left and wishlist heart
  bottom-right never overlap. "Add to cart" is on one line.
- [ ] Perfumes tab shows perfumes only; Bundles tab shows compact bundle
  cards (2 across on phone). Tabs scroll away naturally; only the slim
  header stays pinned.
- [ ] Live search finds a perfume by MONTU name and by inspired-by name in
  under 10 seconds, with a clear button. Bundle search matches bundle
  contents.
- [ ] Shop by mood buttons carry scent-family colours and fill when
  selected, including Musk / Clean and Spice as real filters.
- [ ] Filter, open a perfume, press Back, and land in the exact place:
  same page, filter, search, and scroll position.
- [ ] Perfume page shows name, price, offer, quantity and Add, and
  delivery and Cash on Delivery information before story and notes.
  Related perfumes match the scent family.
- [ ] Cart: one checkout button, Continue as a text link, big quantity
  buttons, free-delivery progress bar after offers, add-to-cart message
  does not block scrolling.
- [ ] Checkout: governorate starts unchosen, inline errors at the field,
  Egyptian phone validation accepts +20 and 0020, order summary always
  visible, optional instructions tap-to-open, no coupon field anywhere.
- [ ] Guest Cash on Delivery checkout with a wrong phone first (inline
  error), then correct: exactly one order even with double taps, order
  code shown big with a copy and track option.
- [ ] Tracking with order code plus phone works. Wrong phone reveals
  nothing. Phone number alone reveals nothing. Lost-code recovery reveals
  only code, status, and city or governorate.
- [ ] Guest cart and past orders persist in the same browser after
  reopening the site.
- [ ] PC layout uses the full width, looks professional, and has no large
  empty gaps. Sidebar is full-width on phone and 400 pixels on laptop.
- [ ] No Admin link or Admin access anywhere in the public shop.
- [ ] Contact page, footer, and sidebar show real WhatsApp, Instagram,
  email, and working hours. No "coming soon" dead ends.
- [ ] Returns and exchange policy, Cash on Delivery explanation, and
  delivery estimate are visible without hunting.

## Money and operations

- [ ] Delivery fee, free-delivery threshold, and delivery estimate in
  Store Settings match the chosen delivery method, and the shop, cart,
  and checkout all show the same figures.
- [ ] Order process agreed: who confirms Cash on Delivery orders, who
  packs, who hands parcels to the courier, how cash returns, and how
  cancellations and returns are handled.
- [ ] Low-stock alerts, order search, and export checked in Admin.
- [ ] Backups planned for the database and product images, and a restore
  tested at least once. (Hosting estimates above included backups for the
  Hetzner option; confirm what the chosen plan really includes.)
- [ ] Production secrets set properly. Local development defaults in
  `.env` must not be used on a public server.
- [ ] HTTPS (secure connection) working on the real domain before taking
  real orders.

## Sourcing warning (do not skip)

- [ ] Perfume-oil sourcing prices from the earlier guide are not trusted.
  On 12 December 2026 Youssef reported a friend said the data and prices
  were old or fake, and the re-check found the friend partly right. Only
  use real, sourced data with links for buying decisions.
- [ ] First test buy, as recommended from the review research: at Al-Aqsa
  in Mansheya, Alexandria, in front of Zenqa El-Setat Mall, in the smallest
  quantities they will sell before any kilo order — La Brone Baccarat
  Rouge 540 (code 735692) and La Brone Sauvage (code 775691), the codes
  photographed on Al-Aqsa's shelves. Al-Aqsa publishes no price for either,
  so confirm prices in person. The old Obelaw figures are withdrawn.
- [ ] Cairo benchmark only, for negotiation (Halim, Attaba; house lists
  dated 20 September 2026, read live 12 December 2026; confirm on WhatsApp
  before paying): Sauvage from 2,800 EGP per 1 kilogram list, Baccarat
  Rouge from 3,300 EGP per 1 kilogram list. A different house or code is a
  different oil, so these are negotiating ranges, not like-for-like prices
  for Al-Aqsa's La Brone codes. No order was placed.
- [ ] No Egyptian supplier checked has a verifiable per-oil best-seller or
  highest-reviewed ranking. By review trust from the research: Al-Aqsa
  (Mansheya) first, Halim Group (Cairo) second, Harfoush (Desouk) third.
  Treat any "best-selling oil" claim without evidence as unproven.

## Launch day

- [ ] Deploy the exact code that passed the phone checks. No untested
  changes on launch day.
- [ ] Place one real end-to-end test order on the public site, track it,
  then cancel or clean it up correctly so stock and money stay right.
- [ ] Confirm the public site shows real products, real contacts, correct
  delivery figures, and no test data, no coupon field, and no Admin link.
- [ ] Tell customers only what is true: Cash on Delivery live, card
  payment only if Paymob is really connected, delivery times only as
  promised by the chosen delivery method.
