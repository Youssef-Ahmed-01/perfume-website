# JACKAL — Shopify UX / Performance Analysis: what to copy, what to skip

Draft created 2026-12-15 for Youssef. Sources accessed 2026-12-15 (listed at end).
JACKAL = Egypt perfume store, English, EGP, Cash on Delivery (COD) first, Paymob card
payment "coming soon" (never faked), custom Next.js + Django + PostgreSQL,
cream/charcoal, colour by scent family, mood filters, scent finder, automatic
offers with no coupon codes, bundles in their own tab.

**How to read this:** Shopify claims are cited. JACKAL "today" is taken from
`shopify-level-ux-checklist-rebuild.md` (2026-12-14), `platform-cost-comparison-egypt.md`
(2026-12-14) and MEMORY.md rules — **not** from a live audit of the laptop repo
(this task did not touch the laptop/repo). Where the checklist says MUST/SHOULD
and memory does not confirm it shipped, I mark JACKAL as "planned / verify", not done.
Effort figures are my estimates for one developer (Muse + Youssef testing),
not quoted prices: S = under a day, M = 2–5 days, L = 1–2 weeks.

---

## 1. Short answer

Shopify does not feel better because of one magic feature. It feels better
because five boring layers are already finished and tested on millions of stores:

1. **Fast first paint** — lean theme, resized WebP images from a CDN, no layout jumping.
2. **Instant finding** — predictive search + filters that never dead-end.
3. **Cards and product pages that answer in one glance** — photo, price, offer, Add.
4. **Cart drawer + one-page checkout** — never lose your place, never re-type.
5. **Trust after the click** — confirmation, tracking link, account, emails that just arrive.

JACKAL can match layers 1–4 and most of 5 in custom code, cheaply, **before launch**,
because the catalogue is small (test catalogue 20 perfumes + 3 bundles; 50ml only;
12 per page). What JACKAL cannot copy — and in Egypt mostly does not need to — is
Shop Pay / Shopify Payments, the Shop app, and Shopify's zero-maintenance hosting.
Shopify Payments is not available to Egypt-based stores, so an Egyptian Shopify
store also checks out through Paymob/Kashier-type gateways and pays Shopify an
extra transaction fee on top (2% on Basic in the earlier cost comparison).
That removes Shopify's single biggest checkout advantage in this market.

So the goal is not "become Shopify". The goal is: **Shopify's discipline,
JACKAL's identity** — cream/charcoal, scent-family colours, mood buttons, scent
finder, bundles tab, automatic offers, COD-first. If it adds crowding, it does
not ship (existing JACKAL rule).

---

## 2. What Shopify actually does in 2025–2026

### 2.1 Themes: Dawn (reference) and Horizon (new flagship)

- **Dawn** is Shopify's long-running free reference theme: product-first, cart
  drawer, quick add, mega menu, colour swatches. It is still updated
  (16.2.0 reported Nov 2026 in secondary coverage).
- **Horizon**, launched with Shopify's Summer '25 Edition on 21 May 2025, is the
  new free flagship family (10 presets on one codebase) built on nested
  "theme blocks" (up to 8 levels), with quick buy, slide-out cart, sticky
  add-to-cart on by default, enhanced search, swatch filters, back-in-stock
  alerts, stock counter, badges, image zoom/rollover and AI block generation
  in the editor. [Horizon sources below]
- Lesson for JACKAL: the merchant-editable block editor is the part we should
  **not** copy (huge effort, low customer value at 20 products). The customer-
  facing patterns inside Horizon — sticky buy bar, quick add, slide-out cart,
  badges only when true, zoom — are exactly the patterns to copy.

### 2.2 Performance / Core Web Vitals

Google's "good" thresholds, at the 75th percentile of real visits:
**LCP ≤ 2.5s** (main content appears), **INP ≤ 200ms** (tap responds),
**CLS ≤ 0.1** (page does not jump). [CWV sources below]

Shopify publishes real-user theme performance. Data last updated **08 Dec 2026**:
across themes, median 88.5% of shops pass all three CWVs; **Dawn 89.8% pass**
(LCP 94.7% good, CLS 97.6%, INP 96.1%) and **Horizon 89.8% pass**
(LCP 97.0%, CLS 97.3%, INP 94.2%), for eligible shops (≥100 views/day, custom
domain, latest 3 theme versions, all devices combined). Shopify itself warns
real performance also depends on apps/third-party code and customisations, and
advises reviewing apps/tags and monitoring real-user data.
[Shopify performance table, accessed 2026-12-15]

Two honest caveats:

- Those are **shop-level pass shares on established stores**, not a promise that
  any new Shopify store is fast. Independent crawls of phone field data report
  lower pass rates for Dawn-family stores (e.g. 88.3% in one Oct/Nov 2026
  analysis; other samples lower still). Method and sample differ — treat all
  of them as "lean theme + few apps = usually passes", not a guarantee.
- Shopify-linked analysis reported in 2026 coverage associates each extra
  100ms of LCP with about 3.5% lower conversion. That is a **correlation across
  stores**, reported second-hand; use it as direction ("speed matters"),
  never as "JACKAL will gain X% by saving Y ms".

**Why Shopify stores are usually fast:** images are served from Shopify's CDN
with automatic format negotiation (WebP to browsers that accept it), on-the-fly
resizing to the width the theme requests, responsive `srcset`, long caching,
and lazy-loading below the fold — provided the theme requests the right sizes
and does not lazy-load the main (LCP) image. [Image sources below]

**Why Shopify stores get slow:** apps. Every app that injects scripts/styles
on every page costs LCP/INP/CLS. One 2026 analysis of 273 stores found average
mobile PageSpeed falling as detectable app count rose (53.2 at 1–2 apps to
38.3 at 16+; vendor study, small top group — direction only). Shopify's own
guidance is the same: remove non-essential apps, audit third-party code.
[App-bloat sources below]

JACKAL advantage here is real: **zero apps by design**. A small Next.js store
with `next/image` (automatic WebP/AVIF, responsive sizes, lazy-load, fixed
dimensions to prevent CLS), `next/font` (self-hosted fonts), server components
by default and almost no third-party scripts can beat a typical app-loaded
Shopify store — *if* we enforce a budget and measure on a mid-range Android
on Egyptian mobile data, not on the laptop. [Next.js sources below]

### 2.3 Search and filters

Shopify's built-in search + free **Search & Discovery** app provide: predictive
(typeahead) search with product/collection/page suggestions, typo tolerance,
partial match, automatic synonyms, product boosts, faceted filters (standard:
availability, category, price, type, tags, vendor; custom: options/metafields),
related/complementary products, and search analytics including zero-result
terms. Documented limits (max 25 filters, 100 values per filter, no filters
above 5,000 products in a collection) are irrelevant at JACKAL's size.
[Search sources below]

JACKAL adaptation: our search must match **JACKAL name + inspired-by name**
(and bundle contents) — that is more valuable for perfume than generic
synonyms. Add typo tolerance and recent searches; log zero-result searches
in Admin so Youssef sees what customers wanted and did not find.

### 2.4 Product cards and product page

The Shopify pattern (Dawn/Horizon): consistent card (photo, title, price,
compare-at price + sale badge when true, quick add, second image on
hover/rollover in Horizon), product page with swipe/zoom gallery, variant
picker, sticky add-to-cart (Horizon default; Dawn needs code/app), stock
counter / back-in-stock, related products, reviews via app.
[Horizon/sticky sources below]

JACKAL already has stronger identity here: scent-family colour, mood buttons,
quick-view eye bottom-left, wishlist heart bottom-right, inspired-by line.
Keep those; add Shopify's discipline: one Add button on one line, price +
offer visible without opening the page, delivery/COD line **before** the long
notes story, sticky mobile buy bar that toasts never cover, related by scent
family/gender (never "first 4 in catalogue").

### 2.5 Cart drawer

Slide-out cart that keeps the shopper on the page, quantity steppers,
free-shipping progress in many themes/apps, one-tap checkout button.
JACKAL checklist already specifies the better Egypt version: free-delivery
progress **calculated after offers**, per-line offer savings, "add 1 more to
unlock Buy 2 Get 1" hint, remove-with-undo, guest cart persists in browser,
merge on login. That is equal or better than stock Shopify for our offers —
provided it is actually built and tested (verify).

### 2.6 Checkout and Shop Pay — the honest Egypt gap

Shopify's one-page checkout is the default on Basic/Shopify/Advanced: contact,
delivery, shipping and payment on one screen, pre-filled sections auto-collapse
for known buyers, order summary always visible. Shopify claims its checkout
outperforms competitors by an average of 15% and that one-page completion is
about 4 seconds faster on average; Shop Pay (saved identity/address/card across
Shopify stores) is claimed to convert up to 50% better than guest checkout in
Shopify-commissioned studies. Treat all three numbers as **Shopify's own
marketing/study claims**, direction only. [Checkout sources below]

**Egypt reality:** Shopify Payments is not offered in Egypt (not on Shopify's
supported-countries list; UAE is, Egypt/Saudi/Kuwait/Qatar/Bahrain/Oman are
not, per Dec 2026 coverage checked against Shopify Help). Therefore:
no true Shop Pay, no Shopify Payments card rates; cards/wallets go through
Paymob (cards incl. Meeza, Apple Pay in its Shopify apps), Kashier, Fawry-type
providers, plus COD; Shopify adds its third-party transaction fee
(2% Basic / 1% Grow / 0.6% Advanced / 0.2% Plus in current coverage) on
gateway-paid orders, none on COD. [Egypt payment sources below]

Conclusion: in Egypt, Shopify checkout = good one-page form + Paymob.
JACKAL checkout = our one-page form + Paymob (when connected) + COD first-class.
**The gap is closable.** What we must copy is the form discipline: fewest
fields, inline errors at the field, Egyptian phone validation (+20 accepted),
governorate starts unchosen, live order summary, no duplicate order on
double-tap, big order code + copy + track button on confirmation.
What we cannot copy yet is saved-card express checkout; the Egypt equivalent
later is Apple Pay / wallet via Paymob, only when volume justifies it.

Market context (estimates, sources disagree — do not quote as exact):
published 2025 estimates put COD at roughly 45–70% of Egyptian e-commerce
depending on measure (orders vs value vs shoppers), and smartphones at about
72% of transaction value (Mordor Intelligence 2025 estimate) with other
sources saying over 80% of transactions from phones. Direction is unanimous:
**phone-first, COD-first, WhatsApp trust.** [Egypt market sources below]

### 2.7 Accounts, order emails, tracking

Current Shopify customer accounts are passwordless: email + one-time 6-digit
code (legacy password accounts deprecated Feb 2026 in coverage), sessions up
to 365 days, orders/addresses/profile, self-serve returns and store credit,
optional Sign in with Shop / Google / Facebook. Order confirmation, shipping
confirmation/update, out-for-delivery and delivered emails are automatic,
linking to a durable order-status page reachable from email, account, or
order number + email/phone verification. [Account/notification sources below]

JACKAL must keep its stricter privacy rule, which is better for Egypt COD:
tracking requires **order code + checkout phone, never phone alone**;
lost-code recovery reveals only code/status/city, never street address.
Copy Shopify's *reliability* (every status change sends a branded email from
our own domain, with tracking link), not its looser lookup. Passwordless
email-code login is worth copying **after launch** if password resets become
support pain — it removes forgot-password entirely. Do not build store credit /
self-serve returns until returns volume is real.

### 2.8 SEO and analytics

Shopify gives, out of the box: auto sitemap.xml, sensible robots.txt (blocks
cart/checkout/account/filtered duplicates), canonical tags, SSL, editable
title/description per product/collection/page, theme-generated product schema,
and Analytics reports including conversion-rate breakdown
(sessions → cart additions → reached checkout → completed), sessions by
referrer/device, abandoned checkouts list, and search-term reports.
[SEO/analytics sources below]

None of this is Shopify magic; all of it is a checklist JACKAL must do once in
Next.js/Django: sitemap, robots, canonicals (especially collection/filter
URLs), Product JSON-LD with real price/availability in EGP, Open Graph images,
Search Console submission, and a simple funnel view (even GA4 + Admin counts
to start). The risk is not difficulty — it is forgetting. Put it in the
pre-launch list below.

### 2.9 Apps, hosting, reliability — Shopify's real moat

Shopify hosting is fully managed: CDN, unlimited/unmetered bandwidth, SSL,
PCI compliance, automatic updates/patches/backups, traffic-spike absorption;
Shopify marketing cites 99.9–99.99% uptime figures (claim, varies by page/plan).
Apps add reviews, bundles, loyalty, subscriptions, WhatsApp, shipping, etc.
in minutes — at monthly cost and speed cost. [Hosting/app sources below]

JACKAL custom equivalent: one small VPS (Hetzner ~€6–7/mo incl. backups in
earlier advice) or Railway Hobby ($5/mo + usage), Docker Compose, Cloudflare
free CDN/DNS in front, automated backups, uptime check, and **our** maintenance.
Cheaper and fully owned (cost comparison: custom cheapest above ~150
orders/month; Shopify Basic Egypt ~1,700 EGP/mo COD-only fixed vs custom
~350 EGP/mo at launch volumes — Dec 2026 estimates, confirm at signup),
but reliability is now our job: backups must be tested, updates scheduled,
and a down store at Eid/launch spike is our problem, not Shopify's.
That operational discipline is part of "Shopify-level UX" customers feel.

---

## 3. Honest comparison: Shopify vs JACKAL today

JACKAL column = checklist + memory as of 2026-12-15. "Verify" = planned in
checklist, not confirmed live in this analysis. Do not present "verify" rows
to customers as done.

| Area | Shopify (Dawn/Horizon, Egypt store) | JACKAL today (assumed) | Gap / verdict |
|---|---|---|---|
| Speed / CWV | Lean theme + CDN WebP; Dawn/Horizon ~89.8% shops pass all CWV (Shopify data 08 Dec 2026, eligible shops) | Next.js, small catalogue; budget "<2.5s interactive mid Android/4G" in checklist; real photos/hosting not live yet | **Winnable.** No apps. Must measure on real phone + mobile data; image discipline decides it |
| Images | Auto WebP, resize, srcset, lazy-load via CDN/theme | Test/placeholder images; real bottle photos pending; one template required | **Gap until real photos.** Same cap/label/scale/background, `next/image`, priority only on LCP image |
| Search | Predictive, typo-tolerant, synonyms, boosts, zero-result reports | Live search by JACKAL + inspired-by name, clear button; bundle-contents search (memory) | **Close.** Add typo tolerance, recent searches, zero-result log in Admin |
| Filters | Facets via Search & Discovery, chips, counts | Mood buttons with scent colours, collections Men's/Women's/Unisex, unisex in all three | **JACKAL identity stronger.** Verify filter drawer + removable chips + honest counts + sort |
| Cards | Photo/price/badge/quick add, 2nd image rollover (Horizon) | Card + inspired-by, eye quick-view, heart wishlist, offer badge planned | **Close.** Verify one-line Add, compare-at price, sold-out honesty |
| Product page | Gallery zoom, sticky ATC (Horizon), stock/back-in-stock, related, reviews app | Notes/quote/inspired-by restored; sticky bar, delivery dates, FAQ/reviews in checklist | **Verify sticky bar + delivery/COD before story.** Reviews only from delivered orders, never invented |
| Scent finder / mood | No native equivalent (app/custom) | Scent finder under pagination, mood filters with family colours | **JACKAL advantage.** Keep; do not bury it, do not crowd shop with it |
| Bundles | App or native bundles (plan-dependent), generic | Own Bundles tab, compact grid, saving vs separate (up to 650 EGP banner), component stock planned | **JACKAL advantage if atomic stock deduction verified** |
| Offers | Automatic discounts + codes; complex BOGO scope often app/Plus | Automatic only, no coupons, Buy X Get Y / % presets, scope all/only/except, cheapest free, no double-discount | **JACKAL advantage for Youssef's model.** Verify everywhere: card, cart, checkout agree |
| Cart | Slide-out drawer, persistent | Drawer + free-delivery-after-offers progress, savings lines, undo (checklist) | **Verify.** This is where offers trust is won/lost |
| Checkout | One-page default, auto-collapse, summary; Egypt: Paymob/Kashier + COD, +2% Shopify fee on gateway orders (Basic) | Guest COD checkout, code+phone tracking; Paymob not connected, "coming soon" | **Closable gap.** Copy form discipline; connect Paymob properly (hosted, webhook-verified) or stay COD-only honestly |
| Express pay | Shop Pay **not available in Egypt** (no Shopify Payments); Apple Pay via gateway possible | None; Apple Pay/wallet via Paymob possible later | **No Egypt gap today.** Later-never until card share justifies |
| Accounts | Passwordless email code, 365-day session, returns/store credit | Customer accounts added (memory); password flow; guest cart/orders persist in browser | **Good enough at launch.** Passwordless = Next, if reset pain appears |
| Emails / tracking | Automatic branded notifications + order-status page + Shop app | Confirmation/status emails in checklist; tracking code+phone; WhatsApp option planned | **Verify emails actually send from own domain.** Shop app: never copy |
| SEO | Sitemap/robots/canonical/schema/SSL automatic | Next.js can do all; not confirmed done | **Checklist gap, cheap to close pre-launch** |
| Analytics | Funnel, referrer/device, abandoned checkouts, search terms built in | Admin offers/orders; funnel/search analytics not confirmed | **Gap.** Start GA4/Search Console + simple Admin funnel; no heavy tag manager |
| Admin / ops | Polished Admin, roles, apps, Flow (plan-dependent) | Django Admin is launch Admin; custom dashboard deferred; admin hidden from customers | **Acceptable.** Django Admin ugly-but-fast; never expose to customers; low-stock + order search must work |
| Hosting / reliability | Managed, CDN, spikes, patches, backups included | VPS/Railway choice pending; domain/handle not yet claimed/bought (memory) | **Biggest real gap: operations.** Backups, monitoring, updates, Cloudflare — pre-launch must |
| Cost (Egypt, COD) | ~1,700 EGP/mo fixed at launch volumes (estimate, Dec 2026 comparison) | ~350 EGP/mo fixed (estimate) | **JACKAL cheaper**, especially above ~150 orders/mo; maintenance time is the hidden cost |
| Brand freedom | Theme limits; checkout customisation limited off Plus | Full cream/charcoal, scent colours, Arabic-free English store, custom offers | **JACKAL advantage.** Do not trade it for generic Shopify look |

---

## 4. Roadmap

### NOW — pre-launch, cheap, do before real customers

| # | Action | Effort (est.) | Impact | JACKAL adaptation |
|---|---|---|---|---|
| N1 | **Performance budget + real-phone test**: shop/product/checkout on mid-range Android, mobile data, sunlight; LCP/INP/CLS targets (≤2.5s / ≤200ms / ≤0.1 at p75 goal); fix top 3 blockers only | M | High — first impression = trust | 12/page stays; perfumes+price+Add above fold; no sideways scroll 360–430px |
| N2 | **Image system**: one bottle template, real photos only (no fake photography), `next/image` everywhere, correct `sizes`, priority/fetchpriority only on LCP image, lazy below fold, fixed aspect ratios, self-hosted fonts via `next/font` | M (photo shoot is Youssef time, not code) | High — biggest LCP/CLS lever | Cream background consistent; notes/box shared templates labelled honestly |
| N3 | **Hosting done properly**: choose VPS vs Railway, domain + HTTPS, Cloudflare free CDN, automated DB+media backups **with one restore test**, uptime alert, Docker restart policy, staging = laptop, production ≠ laptop | M | High — reliability customers feel | Keep DB port localhost-only; admin hidden; secrets in env, never in repo |
| N4 | **Checkout discipline pass**: one page, fewest fields, governorate unchosen, EG phone validation inline, live summary (items/bundle contents/offers/delivery/total), double-tap idempotency, confirmation big code + copy + track | M | High — COD conversion | COD first-class; Paymob shown only when truly connected; free delivery after offers, stated plainly |
| N5 | **Cart drawer verification**: free-delivery progress after offers, per-line savings, unlock hint, undo remove, guest persistence, merge on login | S–M | High | One upsell max, dismissible; never crowd |
| N6 | **Search/filter finish**: predictive results with photo+price, inspired-by match, typo tolerance (simple), recent searches, filter drawer + chips + honest counts, sort, Back restores exact place | M | High | Mood colours stay on buttons; scent finder stays under pagination |
| N7 | **Product page order**: name/price/offer/qty-Add/delivery+COD before story; sticky mobile buy bar; gallery swipe+zoom (3 honest images); related by family; returns/contact visible | M | High | Longevity/sillage only when honestly tested; no invented claims |
| N8 | **Trust plumbing**: real WhatsApp/Instagram/email/hours everywhere, order emails from own domain (confirmed/shipped/delivered) with tracking link, forgot-password works, lost-code recovery privacy rules tested | M | High — Egypt COD trust | WhatsApp confirmation only with consent; tracking code+phone only |
| N9 | **SEO basics once**: titles/descriptions, canonicals, sitemap.xml, robots.txt, Product JSON-LD (EGP price/availability), OG images, Search Console + submit sitemap, redirects for renamed DEEP→JACKAL URLs if any public | S–M | Medium now, compounds | English only; inspired-by names in title/description carefully (no trademark stuffing — "inspired by" wording) |
| N10 | **Analytics lite**: GA4 (deferred/lazy script) + Search Console + Admin counts (orders, revenue, low stock, zero-result searches, funnel counts from own events if cheap) | S | Medium | No tag-manager bloat; measure before adding anything |
| N11 | **Launch acceptance test** (checklist §10) on real phone, hand-calc totals with Buy 2 Get 1, wrong-phone tracking reveals nothing | S | High | Youssef verdict on phone + laptop before launch announcement |

### NEXT — first month / after real orders exist

| # | Action | Effort (est.) | Impact | JACKAL adaptation |
|---|---|---|---|---|
| X1 | Reviews from delivered orders only, moderated, photos, verified mark; stars on card only then | M | High once orders exist | Never invented/fake social proof (locked rule) |
| X2 | Paymob live: hosted checkout, webhook-verified, Meeza/wallets/Apple Pay as contracted, clear failure/retry states, reconcile in Admin | M–L (depends on Paymob onboarding) | High if card demand real | COD stays first; never fake card option; confirm contracted rate (earlier published 2.75% + 3 EGP — re-confirm) |
| X3 | Abandoned checkout recovery: email first, WhatsApp only with consent, one reminder, easy resume link | M | Medium | No spam; Egypt WhatsApp habit, with consent |
| X4 | Passwordless email-code login (Shopify-style) if password resets/support show pain; saved addresses | M | Medium | Keep guest checkout + code+phone tracking regardless |
| X5 | Search merchandising from data: boosts/synonyms from zero-result log, best-selling sort only with real sales | S | Medium | Inspired-by synonyms are the perfume win |
| X6 | Discovery/sample set credited toward full bottle — test, measure, then scale | M (ops + code) | Medium–High for perfume | Scent finder can recommend the set; keep shop uncluttered |
| X7 | Admin dashboard glance: today orders/revenue/low stock/pending returns; low-stock alerts; CSV export | M | Medium (Youssef time) | Django Admin remains; custom dashboard only if pain proven |
| X8 | Delivery improvement: real dates by governorate, courier tracking link in email/WhatsApp, zone pricing decision with real courier rates | M (ops) | High for COD refusal rate | Fee decision pending: keep 70 / ~100 / zones — decide with data, do not guess |

### LATER / NEVER

| Item | Verdict | Why |
|---|---|---|
| Shop Pay clone / saved-card wallet | Later, only via Paymob Apple Pay/wallets | Not available via Shopify in Egypt either; card share must justify |
| Loyalty, subscriptions, gift cards, B2B | Later with repeat-purchase data | Crowding + ops before product-market fit |
| Theme/block editor, app marketplace | **Never** | Huge effort, zero customer value at JACKAL scale; Admin fields are enough |
| Shop app / native mobile app | **Never** (for now) | PWA-quality mobile web first; app store cost/support not justified |
| Headless rebuild / framework change | **Never** | Next.js + Django already can hit CWV; rebuild = delay |
| Coupon codes | **Never** (locked) | Automatic offers are JACKAL's model |
| Fake reviews, fake photos, invented notes/claims | **Never** (locked) | Trust is the brand in Egypt COD |
| Arabic version | Later only if data demands | Removed by Youssef 2026-12-12; English-only locked for launch |
| Heavy chat widget / popups / exit-intent | **Never** at launch | INP/CLS cost, crowding; WhatsApp link is enough |
| Personalisation/AI recommendations | Later with traffic | Related-by-family + scent finder beat fake AI at 20 products |

---

## 5. Top 5 actions (if only five things happen)

1. **Real photos + image system + performance budget on a real Android phone (N1+N2).**
   This is 80% of the "Shopify feels fast" gap. No photo template = no launch polish.
2. **Hosting, backups-with-restore-test, Cloudflare, monitoring (N3).**
   Shopify's invisible moat. One down weekend or lost orders database costs more
   than a year of VPS fees.
3. **One-page COD checkout + cart drawer money maths verified by hand (N4+N5).**
   Offers, free-delivery-after-offers, delivery fee, total — card, cart and
   checkout must agree to the pound. Trust lives here.
4. **Predictive inspired-by search + filters + Back-restores-place (N6).**
   Perfume shoppers search the name they know. Finding it in <10 seconds is
   JACKAL's version of Shopify discovery, plus mood/scent-finder identity.
5. **Trust plumbing: real contacts, order emails that arrive, code+phone
   tracking privacy tested (N8).** In Egypt COD, after-order silence kills
   repeat orders and referrals. Shopify automates this; JACKAL must prove it.

Everything else is optimisation. These five are launch.

---

## 6. How we will know it worked (measure, don't vibe)

- **Speed:** PageSpeed Insights / Lighthouse mobile for shop, product, checkout
  (lab) + real-user CWV once traffic exists (Search Console). Budget: LCP ≤2.5s,
  INP ≤200ms, CLS ≤0.1; shop interactive <2.5s on mid Android/4G (checklist).
- **Finding:** time to find a perfume by inspired-by name (<10s test);
  zero-result searches per week → fix synonyms/catalogue.
- **Money funnel:** sessions → add-to-cart → checkout → order, by device;
  COD refusal/return rate by governorate; offer attach rate.
- **Trust:** order-email delivery, tracking lookups, WhatsApp contacts per order,
  repeat orders. Reviews only counted from delivered orders.
- Re-check Shopify/Egypt payment facts before paying for anything: plan prices,
  Paymob contracted rate, courier rates all move.

## 7. Risks / honest limits of this analysis

- JACKAL current state is from checklist/memory, **not a live repo audit** (task
  forbade touching laptop/repo). Every "verify" row needs a screenshot/test
  before Youssef is told it is done — per his 2026-12-14 instruction to
  diff-check/debug/fix before bringing the site back.
- Shopify conversion/speed claims are partly Shopify-commissioned or vendor
  studies; I marked them as claims/correlation/estimates above. Egypt market
  shares are published estimates that disagree by method.
- Custom store maintenance (updates, security, backups, bug fixes) remains
  ours forever. Budget a monthly maintenance slot; that is the real price of
  beating Shopify on cost and brand freedom.

---

## Sources (accessed 2026-12-15)

Internal (JACKAL state and locked decisions):
- `shopify-level-ux-checklist-rebuild.md` (2026-12-14) — MUST/SHOULD/LATER checklist, locked decisions.
- `platform-cost-comparison-egypt.md` (2026-12-14) — Egypt cost estimates, break-even ~150 orders/mo, Paymob published rate to re-confirm.
- MEMORY.md — JACKAL rules: cream/charcoal, scent colours, bundles tab, automatic offers/no coupons, free delivery after offers, tracking code+phone, admin hidden, 50ml/12-per-page, scent finder, real assets only.

Shopify performance / themes:
- Shopify, Aggregated Core Web Vitals performance by Shopify Theme, data updated 08 Dec 2026 — Dawn/Horizon pass shares, methodology, app warning. https://performance.shopify.com/pages/theme-performance-data-table
- Horizon launch/features coverage (Summer '25, 21 May 2025; nested blocks, sticky ATC, quick buy, slide-out cart): https://trafik.plus/blog/shopify-horizon-theme · https://pagefly.io/blogs/shopify/shopify-horizon-theme · https://solomediagroup.com/blogs/insights/shopify-horizon-theme-migration
- Dawn/Horizon sticky add-to-cart difference (Horizon built-in, Dawn not): https://zobaer.me/shopify-sticky-add-to-cart/ · https://frontubo.com/guides/shopify-sticky-add-to-cart-without-an-app
- CWV thresholds and speed/conversion correlation reporting: https://eximiaecom.com/en/blog/shopify-core-web-vitals/ · https://amasty.com/blog/fastest-shopify-themes/

Images / apps / Next.js:
- Shopify CDN WebP/resize/srcset behaviour: https://www.webpery.com/guides/webp-shopify · https://www.codersy.com/blog/shopify-speed-optimization/shopify-image-optimization-checklist-for-2025
- App bloat impact (vendor/secondary, direction only): https://hyperspeed.me/blog/why-shopify-store-slow-after-installing-apps/ · https://www.heyflayr.com/guides/do-apps-slow-down-shopify
- Next.js image/font/script performance patterns: https://webpeak.org/blog/improve-nextjs-website-performance-core-web-vitals · https://dev.to/codexomation/nextjs-performance-optimization-get-95-pagespeed-scores-in-2025-k20

Search / checkout / accounts / notifications:
- Shopify dev docs, Search and discovery (predictive, facets, synonyms, boosts, analytics): https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/search-discovery
- Search & Discovery limits/features coverage: https://redefineweb.com/blog/ecommerce-site-search/ · https://ocontis.studio/blog/post/shopify-faceted-search-search-and-discovery-vs-search-apps/
- Shopify, One Page Checkout (2026) — one-page default, auto-collapse, Shopify's own conversion/speed claims: https://www.shopify.com/blog/one-page-checkout · https://www.shopify.com/enterprise/blog/one-page-checkout
- Customer accounts passwordless coverage: https://www.sledge-app.com/blog/shopify-customer-accounts/ · https://lynxwelldigital.com/blog/shopify-customer-accounts-passwordless-january
- Shopify Help, customer notifications / order status: https://help.shopify.com/en/manual/fulfillment/setup/notifications/customer-notifications · https://help.shopify.com/en/manual/fulfillment/setup/order-status-page/setting-up-order-status-updates

SEO / analytics / hosting:
- Shopify SEO defaults coverage: https://intellai.co.uk/guides/seo/is-shopify-good-for-seo · https://www.creahive.com/guides/shopify-seo/
- Analytics funnel / abandoned checkouts coverage: https://www.shopsicle.co/blog/shopify-traffic-but-no-sales · https://sly-fox-web.com/add-to-cart-no-sales-shopify/
- Hosting/CDN/uptime claims: https://www.shopify.com/blog/ecommerce-hosts · https://www.charleagency.com/articles/how-hosting-works-with-shopify/

Egypt payments / market (estimates, re-check before paying):
- Shopify Payments not in Egypt, Paymob/Kashier, third-party fees: https://www.youssefmohamed.dev/blog/shopify-arabic-store-setup · https://plankit.net/en/blog/shopify-store-egypt · https://qodebites.com/shopify-egypt/ · https://omniterra.io/blog/countries-without-shopify-payments
- Egypt COD/mobile estimates: https://www.vondera.app/en/blogs/ecommerce-in-egypt-2026-market-stats-20261210 · https://halaorders.com/en/blog/egypt-ecommerce-statistics-2026 · https://cloumerce.com/blog/egypt-ecommerce-statistics
