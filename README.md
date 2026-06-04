# Wilson Premier · QR Studio

A standalone, Vercel-hosted QR code generator that always produces **on-brand**
codes for Wilson Premier Properties — Rust/Charcoal palette, rounded modules,
and the phoenix logo embedded in the center.

It is intentionally **separate** from the main `wilson-premier.com` website so it
can deploy, version, and break independently.

## Features

- **Content modes:** Link/URL · WiFi · Contact (vCard) · Raw data (advanced)
- **Brand defaults:** Rust `#9D5F36` rounded dots, Charcoal `#2B2B2B` corner
  eyes, white/linen background. Every control is tweakable but starts on-brand.
- **Center logo:** phoenix icon embedded by default (toggleable), with charcoal /
  original / linen variants and an adjustable size. Codes use maximum
  error-correction (`H`) so they stay scannable with the logo overlaid.
- **Branded card frame:** optional export that wraps the code in a linen / white /
  charcoal panel with the full wordmark lockup and an optional caption.
- **Downloads:** PNG and SVG of the raw code, plus a composed branded-card PNG.

## Develop

```bash
npm install
npm run dev      # http://localhost:3021
npm run build
```

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 ·
[`qr-code-styling`](https://github.com/kozakdenys/qr-code-styling). QR rendering
is fully client-side (no API routes, no database).

## Brand assets

Logo PNGs live in `public/brand/` (copied from the main site's brand kit). Brand
tokens are mirrored in `lib/brand.ts`. The phoenix-only marks
(`logo-icon-*.png`) are used for the QR center; the full lockup
(`wordmark-*.png`) is used for the branded card.

## Deploy

Vercel, Next.js framework preset. `vercel --prod` or connect the repo.
