# Trajan-QR

A premium, **white-labelable** QR code studio. One engine ships per client, each
with its own brand — logo, colors, fonts, default style, enabled content modes,
captions, and domain. It started as Wilson Premier Properties' branded QR studio
and is now config-driven so it can be sent to any client.

Live (default = Wilson): **https://trajan-qr.vercel.app**

## Features

- **Content modes:** Link/URL · WiFi · Contact (vCard) · Raw data (advanced) —
  enabled per client.
- **On-brand by default:** every control starts on the client's brand. Tintable
  center mark (any brand color, canvas mask), rounded/dots/square modules,
  branded-card export with wordmark + caption. Error-correction H so the logo
  stays scannable.
- **Shareable preset links:** configure a code, hit **Copy share link**, and send
  a URL that opens the studio pre-configured — `?p=` carries a compressed,
  versioned preset (content + style + logo + card); `?c=` locks the brand.
- **Two clients today:** `wilson` (luxury lakefront, linen/rust, Playfair) and
  `letmescale` (void-black / surgical-red, General Sans, gatekeeper voice).

## Develop

```bash
npm install
npm run dev                              # Wilson, http://localhost:3021
NEXT_PUBLIC_CLIENT_ID=letmescale npm run dev   # run as LetMeScale
npm run build
```

You can also preview a brand on the running default deploy with `?c=<id>`
(e.g. `localhost:3021/?c=letmescale`).

## Architecture (white-label engine)

Everything brand-specific lives in **`lib/client/`**:

- `types.ts` — the `ClientConfig` schema (palette, neutrals, fonts, logos,
  qr defaults, enabled modes, card backgrounds, content defaults, feature flags).
- `wilson.ts`, `letmescale.ts` — concrete client configs.
- `index.ts` — `resolveClientConfig()` (env `NEXT_PUBLIC_CLIENT_ID` → host → default).
- `fonts.ts` — every client font registered for `next/font`.
- `context.tsx` — provider + `useClientConfig()`; also applies `?c=` brand at runtime.
- `css.ts` — brand → CSS-variable bridge (injected server-side, no flash).

`app/globals.css` is pure semantic tokens (`surface/ink/accent/strong/...`) that
resolve to the injected `--brand-*` vars. `components/qr-generator.tsx` and the
page chrome read only from config. `lib/encode.ts` (URL/WiFi/vCard/raw) is
brand-agnostic. Preset sharing lives in `lib/preset/`.

See `docs/architecture/` for the full design and `docs/research/` for the QR
landscape roadmap.

### Add a new client

1. Drop six assets into `public/clients/<id>/` — the `iconMask` must be a clean
   single-color silhouette (it's tinted at runtime).
2. Copy `lib/client/wilson.ts` → `lib/client/<id>.ts`, set the brand values.
3. Register it in `lib/client/index.ts` (and add fonts to `lib/client/fonts.ts`
   if new families).
4. New Vercel project with `NEXT_PUBLIC_CLIENT_ID=<id>` + the client's domain.

Acceptance: `NEXT_PUBLIC_CLIENT_ID=<id> npm run dev` rebrands fully with **zero
component edits**.

## Deploy

Config-per-deploy: one Vercel project per client, each with
`NEXT_PUBLIC_CLIENT_ID` set and its own custom domain. Shared fixes ship by
pushing to `main` (every project auto-deploys). The default project
(`trajan-qr`) serves Wilson.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 ·
[`qr-code-styling`](https://github.com/kozakdenys/qr-code-styling) ·
[`lz-string`](https://github.com/pieroxy/lz-string) (preset compression).
QR rendering is fully client-side (no API routes, no database).
