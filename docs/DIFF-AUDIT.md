# Diff audit — laptop rebuild vs Muse prototype (2026-12-14)

Youssef verdict: "website is totally destroyed, its not we built before."
Screenshot evidence (before): mobile 390x844 + desktop, headless Chrome on laptop.
Verdict: backend/engine parity good; visual parity FAILED. Regressions found:

## Regressions (before fix)
1. Header/footer used plain text "Deep" — real logo asset (bottle-D + leaf) missing; no favicon.
2. Every card carried a loud black "TEST" badge — prototype had none on cards.
3. Bottle art was a small flat cartoon label, no glass/cap/botanical detail, inconsistent with prototype generated bottle designs.
4. Inspired-by names empty in seed (blank gap on every card); descriptions were "TEST product - replace..." placeholder text; notes empty. Prototype had Jo Malone inspired-by, quotes, plain descriptions/notes.
5. Featured order alphabetical (Deep Amber first) — prototype led with Aqua/Noir/Verve.
6. Card meta long ("Warm & Sweet") risking wrap; eye quick-view was an emoji, not an icon.
7. Cards taller than prototype (aspect 4/4.6 + empty inspired-by line) — fewer Add buttons visible.
8. Account page disabled (no auth endpoints) — prototype had accounts.
9. No custom Admin dashboard (Django Admin only) — deferred for launch speed, documented.
10. No order-confirmation email; contact details empty (honest, but a launch blocker).
11. Predictive search dropdown + filter drawer (checklist SHOULD) not built.
12. Brand name hard-coded in several places despite possible rename.

## Fixes applied in recovery
- Real logo in header/sidebar/footer + favicon; brand identity in one file `frontend/src/lib/brand.ts`.
- Bottle art v2: larger bottle, glass gradient + highlight, cap + gold collar, arch halo, botanical leaf, shadow; TEST badge removed from cards (is_test stays in data/Admin).
- Seed restored: inspired-by (Jo Malone test names by family), plain descriptions, top/heart/base notes, quotes kept; `sort_order` featured order Aqua/Noir/Verve first.
- Card meta shortened (Warm/Musk/Night/Woody), aspect 4/4.15, SVG eye icon.
- Customer auth added (register/login/logout/me/forgot request); Django Admin kept for launch (see DECISIONS.md).

## Still different / open
- Real product photos, names, prices, notes (test catalogue until Youssef supplies).
- Real WhatsApp/Instagram/email; delivery fee decision; Paymob; domain/hosting; brand name decision.
- Predictive search + filter drawer; custom Admin dashboard (post-launch).
