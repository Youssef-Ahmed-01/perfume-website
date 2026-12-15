# JACKAL Performance — measured 2026-12-15 (laptop, local Docker)

Real measurements from the dell-g3 laptop stack, not estimates.
Production on a VPS + HTTPS + Caddy gzip/zstd will differ; re-measure
after deployment with the same commands.

## Lighthouse (mobile simulation, headless Chrome, shop home)

Run: `npx lighthouse http://localhost:3000/ --only-categories=performance,accessibility,best-practices,seo`

| Category | Score |
|---|---|
| Performance | **95** |
| Accessibility | **97** (contrast + label fixes applied after this run; re-check after deploy) |
| Best practices | **100** |
| SEO | **100** |

| Metric | Value |
|---|---|
| First Contentful Paint | 0.8 s |
| Largest Contentful Paint | 2.8 s |
| Speed Index | 0.8 s |
| Time to Interactive | 2.8 s |
| Total Blocking Time | 70 ms |
| Cumulative Layout Shift | 0.001 |
| Total byte weight | 211 KiB |

LCP is the main improvement target. It is simulated slow-4G mobile
against a laptop; the catalogue API call after hydration is the likely
contributor. Options if real-device testing confirms slowness:
server-render the first shop page, or cache the products API response
at Caddy for a few seconds. Do not optimise blindly before launch data.

## Build sizes (Next.js production build)

- First Load JS shared by all pages: **102 kB**
- Shop home `/`: 4.87 kB page, **124 kB** First Load JS
- Product page: 3.23 kB, 122 kB First Load · Bundle: 2.03 kB, 121 kB
- Checkout: 2.96 kB, 122 kB · Account: 2.81 kB, 121 kB · Track: 2.24 kB
- Docker images: frontend **352 MB** (standalone output; was ~1.02 GB
  before), backend 297 MB, postgres 439 MB

## Page weight (home, measured with curl)

- HTML: 15,941 B raw, **3,922 B gzip**
- JS+CSS referenced: ~170 KB gzip including the legacy polyfills chunk
  (39.6 KB, skipped by modern browsers via `nomodule`); ~130 KB for a
  modern phone browser
- Header logo: 165 KB source PNG → **3.6 KB** served via Next image
  optimisation (resized). Product photos will get the same treatment
  (AVIF/WebP, responsive sizes, lazy below the fold) once real photo
  links are entered in Admin; placeholder bottle art is pure CSS/SVG
  and weighs nothing.

## Response times (localhost, 5 runs each, warm)

| Endpoint | Time | Size |
|---|---|---|
| `GET /` (shop home HTML) | ~2.3 ms | 15,941 B |
| `GET /product/jackal-aqua` | ~13–22 ms | 16,070 B |
| `GET /api/products/?page=1` | ~33–56 ms | 8,328 B |
| `GET /api/health/` | ~2 ms | 56 B |

Localhost numbers only prove the app itself is light; Egypt mobile
network + VPS distance will dominate real timings. The Shopify-level
budget from the UX checklist (interactive < 2.5 s on mid-range Android
/ 4G) is plausible at 211 KiB total weight but must be verified on a
real phone after deployment.

## What was optimised in this pass

- Next.js `output: "standalone"`, compression, security headers,
  immutable caching for `/brand/*`
- `next/image` for logos and product photos (AVIF/WebP, `sizes`, lazy)
- Sitemap/robots/manifest/OpenGraph (SEO 100)
- API pagination capped (`page_size` ≤ 100), DB connection reuse
  (`CONN_MAX_AGE`), gunicorn 2 workers × 4 threads (env-tunable)
- WhiteNoise compressed+hashed Admin static files; Caddy zstd/gzip
  in production
