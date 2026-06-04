<!-- Generated 2026-06-04 by the qr-landscape-research workflow (7 research angles, 78 findings). -->

# Trajan-QR: Modular White-Label Architecture

Turn the Wilson-hardcoded QR studio into a single engine that ships per client,
each with its own brand (logo, colors, fonts, default style, enabled modes,
captions, domain, feature flags). Grounded against the current code at
`/Users/trajanm4air/Desktop/clients/wilson/wilson-qr-generator-active`.

## 0. Current coupling (what has to be broken)

The Wilson brand is welded into the code in five places:

| File | Hardcoded thing |
|---|---|
| `lib/brand.ts` | `BRAND` hex tokens + `LOGOS` PNG paths (the literal coupling) |
| `app/globals.css` | `@theme` color vars, font vars, `.brand-overline` rust `#9d5f36`, all field hex |
| `app/layout.tsx` | Playfair/Work Sans fonts, `metadata.title/description` = "Wilson Premier" |
| `app/page.tsx` | header `<img src="/brand/logo-icon-linen.png">`, "Wilson Premier Properties" copy, footer copy |
| `components/qr-generator.tsx` | `import { BRAND, LOGOS }`; `SWATCHES`, `LOGO_COLORS`, `CARD_BACKGROUNDS`, `LOGO_MASK`, `WORDMARK_CROP_TOP`, default `dotColor`/`eyeColor`, default URLs (`wilson-premier.com`), default vCard org, `fileBase` prefix `wilson-premier-`, caption `"Scan to explore"`, wordmark crop logic |

`lib/encode.ts` is already client-agnostic — leave it alone.

The strategy: **one typed `ClientConfig` is the single source of truth.** Every
hardcoded value above is replaced by a read from that object, surfaced to React
via one `ClientConfigProvider` + `useClientConfig()` hook, and surfaced to CSS
via runtime-injected custom properties.

---

## 1. Client config model

New file: **`lib/client/types.ts`** — the schema. No values, just shape.

```ts
// lib/client/types.ts

/** A brand color token. Hex only (matches CLAUDE.md "always use hex"). */
export type Hex = `#${string}`;

export interface BrandPalette {
  /** Surface/background (Wilson: linen #ECE9E7). */
  surface: Hex;
  /** Primary text / dark surfaces (Wilson: charcoal #2B2B2B). */
  ink: Hex;
  /** Primary accent / CTAs / hover (Wilson: rust #9D5F36). */
  accent: Hex;
  /** Secondary accent / borders / overlines (Wilson: taupe #BCA28A). */
  secondary: Hex;
  /** Darker accent for hover states (Wilson: #874f2c). Optional → derived. */
  accentHover?: Hex;
  /** Extra named brand colors offered as QR swatches. */
  extras?: { id: string; label: string; value: Hex }[];
}

export interface BrandFonts {
  /** Google Font family for headings (Wilson: "Playfair Display"). */
  serif: { family: string; cssVar: string; fallback: string };
  /** Google Font family for body (Wilson: "Work Sans"). */
  sans: { family: string; cssVar: string; fallback: string };
}

export interface BrandLogos {
  /** Clean single-color silhouette used as the TINT MASK for the QR center. */
  iconMask: string;
  /** Full-color icon, used when the user picks "Original". */
  iconColor: string;
  /** Light-on-dark icon for dark headers. */
  iconLight: string;
  /** Wordmark/lockup for the branded card, light + dark variants. */
  wordmarkOnLight: string;
  wordmarkOnDark: string;
  /**
   * Fraction (0–1) of the wordmark asset to crop from the top, so only the
   * text band renders on the card (Wilson: 0.72). If the asset is text-only,
   * set 0.
   */
  wordmarkCropTop: number;
}

export type ContentMode = "url" | "wifi" | "vcard" | "raw";
export type DotStyle = "rounded" | "dots" | "classy-rounded" | "square";
export type CornerStyle = "extra-rounded" | "dot" | "square";

export interface QrDefaults {
  dotColor: Hex;          // Wilson: accent (rust)
  eyeColor: Hex;          // Wilson: ink (charcoal)
  bgColor: Hex;           // Wilson: #FFFFFF
  dotStyle: DotStyle;     // Wilson: "rounded"
  cornerStyle: CornerStyle; // Wilson: "extra-rounded"
  errorCorrection: "L" | "M" | "Q" | "H"; // default "H" (logo room, per research)
  logoEnabled: boolean;
  logoTint: string;       // a palette/extras id, or "original"
  logoSize: number;       // 0.12–0.35, Wilson: 0.26
}

/** A card background option (id, fill, contrasting foreground). */
export interface CardBackground {
  id: string;
  label: string;
  value: Hex;
  fg: Hex;
}

export interface ContentDefaults {
  /** Pre-filled URL field + vCard website (Wilson: "wilson-premier.com"). */
  primaryUrl: string;
  /** Pre-filled vCard company (Wilson: "Wilson Premier Properties"). */
  orgName: string;
  /** Default card caption (Wilson: "Scan to explore"). */
  cardCaption: string;
  /** Download filename prefix (Wilson: "wilson-premier"). */
  filePrefix: string;
}

/** Feature flags — gate the fancy stuff per client/tier (see research §dynamic). */
export interface FeatureFlags {
  brandedCard: boolean;
  logoTinting: boolean;
  transparentBg: boolean;
  svgExport: boolean;
  /** Future tiers — wired as no-ops now, gated here. */
  dynamicCodes?: boolean;     // redirect + analytics
  aiArtCode?: boolean;        // ControlNet / QR Monster tier
  bulkCsv?: boolean;
}

export interface ClientConfig {
  /** Stable slug — also the config filename + asset folder name. */
  id: string;
  /** Domains this config serves (for runtime multi-tenant resolution). */
  domains: string[];
  brandName: string;          // "Wilson Premier Properties"
  studioTitle: string;        // "QR Studio"
  metaDescription: string;
  footerText: string;

  palette: BrandPalette;
  fonts: BrandFonts;
  logos: BrandLogos;          // paths are relative to /public/clients/<id>/

  /** Which content modes are exposed, in tab order. */
  enabledModes: ContentMode[];
  qrDefaults: QrDefaults;
  cardBackgrounds: CardBackground[];
  content: ContentDefaults;
  features: FeatureFlags;
}
```

New file: **`lib/client/wilson.ts`** — the first concrete config (extracted
verbatim from today's hardcoded values):

```ts
// lib/client/wilson.ts
import type { ClientConfig } from "./types";

export const wilson: ClientConfig = {
  id: "wilson",
  domains: ["qr.wilson-premier.com", "wilson-qr.vercel.app", "localhost"],
  brandName: "Wilson Premier Properties",
  studioTitle: "QR Studio",
  metaDescription:
    "Generate on-brand QR codes for Wilson Premier Properties — links, WiFi, contact cards, and more.",
  footerText: "Every code is generated on-brand · Wilson Premier Properties",
  palette: {
    surface: "#ECE9E7", ink: "#2B2B2B", accent: "#9D5F36",
    secondary: "#BCA28A", accentHover: "#874F2C",
    extras: [
      { id: "ruby", label: "Ruby", value: "#AD1D23" },
      { id: "navy", label: "Navy", value: "#202B54" },
      { id: "forest", label: "Forest", value: "#337D58" },
      { id: "gold", label: "Gold", value: "#B08D57" },
    ],
  },
  fonts: {
    serif: { family: "Playfair Display", cssVar: "--font-playfair",
             fallback: 'Georgia, "Times New Roman", serif' },
    sans:  { family: "Work Sans", cssVar: "--font-work-sans",
             fallback: "ui-sans-serif, system-ui, sans-serif" },
  },
  logos: {
    iconMask:        "/clients/wilson/logo-icon-charcoal.png",
    iconColor:       "/clients/wilson/logo-icon-color.png",
    iconLight:       "/clients/wilson/logo-icon-linen.png",
    wordmarkOnLight: "/clients/wilson/wordmark-charcoal.png",
    wordmarkOnDark:  "/clients/wilson/wordmark-linen.png",
    wordmarkCropTop: 0.72,
  },
  enabledModes: ["url", "wifi", "vcard", "raw"],
  qrDefaults: {
    dotColor: "#9D5F36", eyeColor: "#2B2B2B", bgColor: "#FFFFFF",
    dotStyle: "rounded", cornerStyle: "extra-rounded",
    errorCorrection: "H", logoEnabled: true, logoTint: "ink", logoSize: 0.26,
  },
  cardBackgrounds: [
    { id: "linen",    label: "Linen",    value: "#ECE9E7", fg: "#2B2B2B" },
    { id: "white",    label: "White",    value: "#FFFFFF", fg: "#2B2B2B" },
    { id: "charcoal", label: "Charcoal", value: "#2B2B2B", fg: "#ECE9E7" },
  ],
  content: {
    primaryUrl: "wilson-premier.com",
    orgName: "Wilson Premier Properties",
    cardCaption: "Scan to explore",
    filePrefix: "wilson-premier",
  },
  features: {
    brandedCard: true, logoTinting: true, transparentBg: true, svgExport: true,
    dynamicCodes: false, aiArtCode: false, bulkCsv: false,
  },
};
```

New file: **`lib/client/index.ts`** — the resolver (single chokepoint; how the
active config is selected is swappable here without touching components):

```ts
// lib/client/index.ts
import type { ClientConfig } from "./types";
import { wilson } from "./wilson";

const REGISTRY: Record<string, ClientConfig> = {
  wilson,
  // add new clients here
};

/** Server-side selection. Env var wins; domain match is the fallback. */
export function resolveClientConfig(host?: string): ClientConfig {
  const byEnv = process.env.NEXT_PUBLIC_CLIENT_ID;
  if (byEnv && REGISTRY[byEnv]) return REGISTRY[byEnv];
  if (host) {
    const hit = Object.values(REGISTRY).find((c) =>
      c.domains.some((d) => host === d || host.endsWith(`.${d}`)),
    );
    if (hit) return hit;
  }
  return wilson; // safe default
}

export type { ClientConfig } from "./types";
```

---

## 2. Where config is injected

One server read at the layout, fanned out three ways: **CSS vars** (for
`globals.css`), **fonts** (Next font loader), and a **React context** (for the
generator + page chrome).

### 2a. CSS bridge — `globals.css` reads vars, layout sets them

`globals.css` stops containing brand hex and instead references vars that the
layout injects. Replace the literal-hex `@theme` block and the
`#9d5f36`/`#6b6661`/`#d8d2cc` literals in `.brand-overline`, `.field-*`,
`.checkerboard` with `var(--brand-*)`:

```css
/* app/globals.css — AFTER */
@import "tailwindcss";

@theme {
  --color-surface: var(--brand-surface);
  --color-ink: var(--brand-ink);
  --color-accent: var(--brand-accent);
  --color-secondary: var(--brand-secondary);
  --font-serif: var(--font-heading), Georgia, serif;
  --font-sans: var(--font-body), ui-sans-serif, system-ui, sans-serif;
}
:root { --background: var(--brand-surface); --foreground: var(--brand-ink); }
.brand-overline { color: var(--brand-accent); /* …rest unchanged… */ }
.field-input:focus {
  border-color: var(--brand-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand-accent) 15%, transparent);
}
```

The layout injects the actual values as an inline `:root` style block (server
component → no flash, no client JS):

```tsx
// app/layout.tsx — key change
const cfg = resolveClientConfig(/* host from headers() */);
// fonts loaded dynamically by family (see 2b)
const cssVars = `:root{
  --brand-surface:${cfg.palette.surface};
  --brand-ink:${cfg.palette.ink};
  --brand-accent:${cfg.palette.accent};
  --brand-accent-hover:${cfg.palette.accentHover ?? cfg.palette.accent};
  --brand-secondary:${cfg.palette.secondary};
}`;
// in <head>: <style dangerouslySetInnerHTML={{ __html: cssVars }} />
```

> Tailwind utility classes used in JSX must migrate off literal brand names.
> `bg-rust` → `bg-accent`, `text-linen` → `text-surface`, `text-charcoal` →
> `text-ink`, `bg-charcoal` → `bg-ink`. The `@theme` aliases above make those
> classes resolve to the runtime vars. (Find/replace pass — see §5.)

### 2b. Fonts — Next font loader keyed off config

`next/font/google`'s static-analysis loader can't take a fully dynamic family
string, so use the **`next/font/google` dynamic import is not allowed** caveat:
keep a small **font map** that registers every font any client uses, and pick by
key. This stays tree-shakeable and avoids a network `<link>`.

```tsx
// lib/client/fonts.ts
import { Playfair_Display, Work_Sans, Cormorant_Garamond, Inter } from "next/font/google";
const heading = {
  "Playfair Display": Playfair_Display({ subsets:["latin"], variable:"--font-playfair", display:"swap" }),
  "Cormorant Garamond": Cormorant_Garamond({ subsets:["latin"], variable:"--font-cormorant", display:"swap" }),
};
const body = {
  "Work Sans": Work_Sans({ subsets:["latin"], variable:"--font-work-sans", display:"swap" }),
  "Inter": Inter({ subsets:["latin"], variable:"--font-inter", display:"swap" }),
};
export function fontsFor(cfg: ClientConfig) {
  const h = heading[cfg.fonts.serif.family as keyof typeof heading];
  const b = body[cfg.fonts.sans.family as keyof typeof body];
  return { className: `${h.variable} ${b.variable}`,
           // expose which var holds heading/body so CSS can map --font-heading
           headingVar: h.variable, bodyVar: b.variable };
}
```

Layout sets `--font-heading` / `--font-body` in the same injected `:root` block
to point at the chosen font's variable. Adding a font for a new client = add one
entry to these two maps.

### 2c. React context — generator + chrome read config

New file **`lib/client/context.tsx`**: a `"use client"` provider that takes the
resolved config (passed from the server layout) and exposes `useClientConfig()`.
`app/layout.tsx` wraps `{children}` in `<ClientConfigProvider config={cfg}>`.

Then the three consuming surfaces read from the hook:

- **`app/page.tsx`** — header `<img src={cfg.logos.iconLight}>`, brand-overline
  `{cfg.brandName}`, `{cfg.studioTitle}`, footer `{cfg.footerText}`. (Page must
  stay a server component; pass `cfg` as a prop or read via a tiny client
  `<Header>`/`<Footer>` that calls the hook.)
- **`app/layout.tsx`** — `metadata` built from `cfg.studioTitle`/`brandName`/
  `metaDescription` via `generateMetadata()`.
- **`components/qr-generator.tsx`** — the big one. Replace every `BRAND.*` and
  `LOGOS.*` reference and every hardcoded constant array with reads from
  `useClientConfig()`:

  | Today (hardcoded) | After (from config) |
  |---|---|
  | `import { BRAND, LOGOS }` | `const cfg = useClientConfig()` |
  | `SWATCHES` | derived from `palette.accent/ink/secondary` + `palette.extras` |
  | `LOGO_COLORS` | same palette set + `{ id:"white" }` |
  | `CARD_BACKGROUNDS` | `cfg.cardBackgrounds` |
  | `LOGO_MASK = LOGOS.iconCharcoal` | `cfg.logos.iconMask` |
  | `WORDMARK_CROP_TOP = 0.72` | `cfg.logos.wordmarkCropTop` |
  | `useState(BRAND.rust)` etc. | `useState(cfg.qrDefaults.dotColor)` etc. |
  | content tabs array | filtered by `cfg.enabledModes` |
  | `url:"wilson-premier.com"`, `org:"Wilson Premier Properties"` | `cfg.content.primaryUrl`, `cfg.content.orgName` |
  | `cardCaption:"Scan to explore"` | `cfg.content.cardCaption` |
  | `` `wilson-premier-${slug}` `` | `` `${cfg.content.filePrefix}-${slug}` `` |
  | card frame / svg / tint / transparent toggles always shown | gated on `cfg.features.*` |

  `lib/encode.ts` is untouched — it already takes inputs and returns strings.

After this, **`lib/brand.ts` is deleted** — its `BRAND`/`LOGOS`/`BrandColor`/
`LogoKey` exports are fully subsumed by `ClientConfig`.

---

## 3. Deployment models compared

| Model | How a client is selected | Pros | Cons | Fit for an agency shipping to many |
|---|---|---|---|---|
| **(a) One repo, runtime multi-tenant** (resolve by `Host` header in middleware/layout) | `resolveClientConfig(host)` | One deploy serves all; configs live together; zero per-client infra | All client assets shipped to everyone; one bad deploy hits all clients; harder per-client billing/SLA; per-tenant custom domain needs wildcard + cert automation | Good for self-serve SaaS later; heavier than needed for bespoke luxury builds |
| **(b) Config-per-deploy** (`NEXT_PUBLIC_CLIENT_ID` env var selects one config; one Vercel project per client) | env var → `REGISTRY[id]` | Same codebase, isolated deploys; each client = its own Vercel project, domain, env, analytics, and blast radius; trivial rollback per client; custom domain is just Vercel's native domain attach | Must redeploy each project to ship a shared fix (mitigated: Git push fans out; or `vercel --prod` loop) | **Strongest** — matches Vercel's "framework preset per project," gives each luxury client real isolation + their own `qr.theirbrand.com`, no tenant-routing code |
| **(c) Template repo cloned per client** | each clone hardcodes its config | Total isolation; client can self-host | Engine code forks N times → fixes don't propagate; the exact maintenance trap to avoid | Reject — defeats "one engine" |
| **(d) Monorepo, per-client packages** (`packages/engine` + `apps/wilson`, `apps/<client>`) | each app imports engine + its config | Shared engine package, isolated app builds, per-app deploy; clean dependency boundary | Monorepo tooling overhead (turborepo/pnpm workspaces); more ceremony than a small studio needs | Good at scale (10+ clients, shared component library); premature for now |

**Recommendation: (b) config-per-deploy now, with the codebase shaped so (d)
is a later lift.** Concretely:

- Keep one Git repo. All configs live in `lib/client/*.ts` and all assets in
  `public/clients/<id>/`.
- One Vercel project **per client**, each with `NEXT_PUBLIC_CLIENT_ID=<id>` and
  the client's custom domain attached natively (Vercel handles the cert — this
  is the "per-client custom domain on the redirect host" trust signal from the
  white-label research, achieved without writing tenant-routing code).
- Shared fixes ship by pushing to `main`; each project auto-deploys. A
  `scripts/deploy-all.mjs` loop (`vercel --prod` per project) covers manual fan-out.
- Because selection is one function (`resolveClientConfig`), flipping to model
  (a) later (resolve by host instead of env) or extracting `packages/engine`
  for (d) is a contained change — no component touches the selection logic.

This gives each luxury client isolation, their own domain, independent
analytics, and a per-client blast radius, while the engine stays single-source.

---

## 4. Asset pipeline

Per-client assets move out of the shared `/public/brand/` into a namespaced
folder so deploys can stay isolated and nothing collides:

```
public/clients/
  wilson/
    logo-icon-charcoal.png   (the TINT MASK — clean single-color silhouette)
    logo-icon-color.png      (full-color, for "Original")
    logo-icon-linen.png      (light, for dark header)
    wordmark-charcoal.png    (lockup on light)
    wordmark-linen.png       (lockup on dark)
  <newclient>/
    ...same six slots...
```

**Onboarding a new client (checklist):**

1. Drop the six assets into `public/clients/<id>/`. Only hard requirement: the
   `iconMask` must be a **transparent-background, single-color silhouette** —
   the tint pipeline (`tintImage`, canvas `source-in`) recolors it to any brand
   color, so it should be the cleanest, most solid version of the mark.
2. Create `lib/client/<id>.ts` (copy `wilson.ts`, swap values). Set palette,
   fonts, logo paths, `wordmarkCropTop`, defaults, enabled modes, features.
3. Register it in `lib/client/index.ts` `REGISTRY`.
4. Register fonts (if new families) in `lib/client/fonts.ts`.
5. New Vercel project, `NEXT_PUBLIC_CLIENT_ID=<id>`, attach domain.

**Auto-tinting of the mark (already half-built):** the existing `tintImage()`
helper in `qr-generator.tsx` is the auto-tint engine — it draws the mask, then
`globalCompositeOperation = "source-in"` + `fillRect` recolors the silhouette to
any hex while preserving anti-aliased edges, with a `tintCache`. This already
makes the QR center logo client-agnostic **as long as `iconMask` is a clean
silhouette**. The only change: the tint color list comes from
`palette.accent/ink/secondary + extras` instead of the hardcoded `LOGO_COLORS`.

For the **header chrome** (the `iconLight` in `page.tsx`) and **card wordmark**,
no runtime tint is needed — those use the pre-made light/dark asset variants
chosen by `cardBackgrounds[].id` (mirroring today's `card.id === "charcoal" ?
lockupLinen : lockupCharcoal` logic, now keyed off the card's `fg` contrast).

> Optional hardening for clients who only supply a logo: add
> `scripts/prep-assets.mjs` (sharp) to auto-generate the light/dark/mask
> variants from one source SVG/PNG — flatten to silhouette for `iconMask`,
> recolor to light for `iconLight`. Not required for launch; the manual
> six-slot drop works today.

---

## 5. Concrete refactor steps (ordered, minimal-risk)

Each step compiles and runs green on its own; Wilson output is byte-identical
until step 7 intentionally changes nothing visual. Run `npm run lint` after each.

**Step 1 — Add the schema (no behavior change).**
Add `lib/client/types.ts`, `lib/client/wilson.ts`, `lib/client/index.ts`,
`lib/client/fonts.ts`, `lib/client/context.tsx`. Nothing imports them yet.

**Step 2 — Move assets.**
`git mv public/brand public/clients/wilson`. Update the (still-present)
`lib/brand.ts` `LOGOS` paths to `/clients/wilson/...` and `app/page.tsx`'s
`<img src>` to `/clients/wilson/logo-icon-linen.png`. App still works, still
Wilson. (Keeps the diff small and reversible.)

**Step 3 — Wire the provider + CSS vars + fonts in `app/layout.tsx`.**
Resolve config server-side, inject the `:root` CSS-var `<style>`, apply
`fontsFor(cfg).className`, wrap children in `<ClientConfigProvider>`, switch
`metadata` to `generateMetadata()` from config. `globals.css` `@theme` and
`.brand-*`/`.field-*` literals → `var(--brand-*)`. Visual diff should be zero
(vars resolve to the same hex). Verify with `npm run dev` on port 3011.

**Step 4 — Convert page chrome.**
`app/page.tsx`: read brand name / title / footer / header logo from config
(via prop or a small client `<Header/>`/`<Footer/>` using the hook).

**Step 5 — Convert `qr-generator.tsx` constants → config.**
Replace `import { BRAND, LOGOS }` with `useClientConfig()`. Replace
`SWATCHES`, `LOGO_COLORS`, `CARD_BACKGROUNDS`, `LOGO_MASK`, `WORDMARK_CROP_TOP`,
all `useState(BRAND.*)` defaults, the content-tabs array (filter by
`enabledModes`), default field values (`primaryUrl`/`orgName`), `cardCaption`,
and the `fileBase` prefix. Derive swatch/logo-color arrays from `palette`.

**Step 6 — Migrate Tailwind brand-name utilities.**
Repo-wide find/replace in JSX: `bg-rust`→`bg-accent`, `text-linen`→
`text-surface`, `text-charcoal`/`bg-charcoal`→`text-ink`/`bg-ink`,
`text-taupe`→`text-secondary`, hover `bg-[#874f2c]`→`bg-[var(--brand-accent-hover)]`.
Confirm `@theme` aliases (step 3) cover every used class.

**Step 7 — Gate features.**
Wrap the branded-card block, SVG-export button, transparent-bg checkbox, and
logo-tint row in `cfg.features.*` checks. With Wilson's flags all `true`, UI is
unchanged.

**Step 8 — Delete the dead coupling.**
Remove `lib/brand.ts`. Grep to confirm zero `from "@/lib/brand"` and zero
literal `#9d5f36`/`#ece9e7`/`#2b2b2b`/`#bca28a` outside `lib/client/*.ts`:
```
rg "lib/brand|#9d5f36|#ece9e7|#2b2b2b|#bca28a" app components --ignore-case
```

**Step 9 — Prove modularity with a second client.**
Add `lib/client/acme.ts` (different palette/fonts/logo/modes), register it, run
`NEXT_PUBLIC_CLIENT_ID=acme npm run dev`. Confirm full rebrand with **zero
component edits**. This is the acceptance test for the whole effort.

**Step 10 — Per-client deploy.**
Create the per-client Vercel project, set `NEXT_PUBLIC_CLIENT_ID`, attach the
custom domain. Add `scripts/deploy-all.mjs` for shared-fix fan-out.

### Files added / changed / deleted

| Action | Path |
|---|---|
| add | `lib/client/types.ts`, `lib/client/index.ts`, `lib/client/wilson.ts`, `lib/client/fonts.ts`, `lib/client/context.tsx` |
| add (later) | `lib/client/<newclient>.ts`, `scripts/deploy-all.mjs`, `scripts/prep-assets.mjs` (optional) |
| change | `app/layout.tsx` (config resolve + CSS vars + fonts + provider + metadata), `app/globals.css` (literals → vars), `app/page.tsx` (chrome from config), `components/qr-generator.tsx` (constants → config + feature gates) |
| move | `public/brand/` → `public/clients/wilson/` |
| delete | `lib/brand.ts` |
| untouched | `lib/encode.ts` (already client-agnostic) |

### Forward hooks (where the research's premium features bolt on)

The `FeatureFlags` already reserve `dynamicCodes`, `aiArtCode`, `bulkCsv`. When
those land they slot into the same config-driven shape:
- **Dynamic codes** (redirect + scan analytics — the paywall line per research):
  add a `/r/[id]` route handler + a `codes` store; `cfg.domains[0]` becomes the
  per-client redirect host, giving the on-brand `qr.client.com` short URL.
- **AI-art tier** (QR Code Monster / DiffQRCoder): a server route behind
  `features.aiArtCode`, brand prompt seeded from `palette` + `brandName`.
- **Bulk CSV**: a route behind `features.bulkCsv` applying `qrDefaults` +
  `logos` as the batch template.

None of these require reopening the brand-coupling decisions — that is the point
of routing everything through `ClientConfig`.
