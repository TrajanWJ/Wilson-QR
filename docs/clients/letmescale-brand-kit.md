<!-- Generated 2026-06-04 by the letmescale-brand-and-preset-links workflow. -->

# LetMeScale — QR Brand Kit

> *Attention Is Leverage. We Control Leverage.*

A dark, clinical, high-end system: **Palantir × Apple × Aston Martin** — monochrome glass, void black, surgical-red used only as punctuation, never as a fill. The QR preset mirrors this exactly: white data modules on void black with red confined to the three finder eyes.

---

## Palette

The brand is almost entirely monochromatic. Red appears **only** as surgical accent. Use the muted dark red from the design docs — **not** the brighter red shipped in the live landing CSS.

| Token | Hex | Role |
|---|---|---|
| Void Black | `#000000` | Page background, hero, **QR background** |
| Surface 1 | `#0A0A0A` | Card solid backgrounds, sidebar |
| Surface 2 | `#111111` | Input fields, elevated panels |
| Surface 3 | `#1A1A1A` | Highest elevation, hover on dark |
| Subtle Black | `#030303` | Subtle section alternation |
| Raised Black | `#050505` | Elevated section backgrounds |
| White (primary text) | `#FFFFFF` | Text — used at **92%** opacity |
| White 55% | `#FFFFFF` @ 0.55 | Secondary text |
| White 30% | `#FFFFFF` @ 0.30 | Tertiary / muted text (footer "Me") |
| Glass Border | `#FFFFFF` @ 0.06 | Default glass borders |
| **Surgical Red** (canonical) | `#991B1B` | **Accent — the "LetMeScale." period; QR eyes & mark tint** |
| Logo Red | `#B91C1C` | Literal wordmark red (red-700) |
| Deep Red Glow | `#7F1D1D` | Faint radial glows only (red-900) |
| ⚠️ Bright Red (shipped) | `#EF1C25` | Live `--color-red` (tokens use `#FF3333`). **Divergent from brand docs — avoid for premium read.** |

**Rule:** red is punctuation, never a surface. If scan reliability is ever a concern in testing, drop to all-white modules + eyes on black and keep red only on the embedded logo.

---

## Typography

| Role | Typeface | Notes |
|---|---|---|
| Heading / display | **General Sans** | Weight 700–900, tight tracking `-0.02` to `-0.03em`. Self-hosted variable woff2. |
| Body / UI | **Outfit** | Weight 400. Google variable font. |
| Data / labels (product) | Geist Sans | Tabular-nums; overlines uppercase `0.2em`. Closest to a "mono/data" role (sans, not true monospace). Not carried in `ClientConfig`. |

---

## Logo Usage

**There is no standalone logo asset.** The brand mark is a pure **text wordmark**:

- **Primary:** `LetMeScale` in white (semibold, tracking-tight) immediately followed by a red period `.` (`#991B1B`).
- **Footer variant (three-tone):** `Let` white + `Me` tertiary grey (white @ 30%) + `Scale.` red.

For a QR center mark, recreate the text wordmark and tint it surgical red (`#991B1B`). The only raster brand surface is the social card `apps/landing/public/og.png` — inspect it only if a bitmap mark is strictly required.

> **TODO:** `iconMask` / `lockup` paths in the config are placeholders. Produce an SVG that renders the wordmark (white + red period) before shipping logo-embedded codes.

---

## Recommended QR Preset

| Property | Value |
|---|---|
| `dotColor` | `#FFFFFF` |
| `eyeColor` | `#991B1B` |
| `bgColor` | `#000000` |
| `dotStyle` | `square` |
| `cornerStyle` | `square` |
| `markTint` | `#991B1B` |
| `logoEnabled` | `true` |

**Rationale.** White data modules on void black give maximum contrast and scannability — the "clinical precision" look with a high error margin. The three finder eyes carry the surgical red (`#991B1B`, the canonical docs accent) so red stays punctuation, never a fill. Square dots + square corners read precise and terminal-like (Bloomberg-terminal aesthetic), matching *"feel like money, not marketing."* Any center mark renders the text wordmark tinted `#991B1B`. Avoid the brighter shipped `#EF1C25` / `#FF3333` — the muted dark red is the on-brand premium choice.

---

## Captions (gatekeeper register)

In-voice, cold-authority lines that mirror the "Qualification Gate / The Room / By appointment" cadence. Each is meant to sit beside the code as the **only** line of text.

1. **Access is by appointment.** ← default
2. The room is behind this.
3. **Qualify. Then we talk.**
4. For operators who already understand money.
5. **No pitch. Direct read.**
6. Bring numbers, not questions.
7. You apply. We decide.
8. The system is on the other side.
9. Proof is behind the code. Decide for yourself.
10. Not for everyone. Find out.

**Tightest three for a single-line card:** *"Access is by appointment." / "Qualify. Then we talk." / "No pitch. Direct read."*

### Banned words / register (do NOT use)
`leverage` (in body copy — lives only in the tagline), `unlock`, `empower`, `elevate`, `game-changing`, `cutting-edge`, `synergy`, `optimize`. Also avoid the generic CTA register entirely: no "scan me," "check us out," "learn more," "tap here to discover," exclamation hype, or emoji.

---

*Sources: LetMeScale VISUAL brand kit + VERBAL identity extracts; `LETMESCALE_BIBLE.md` §1–2 and live copy in `apps/landing/lib/copy/registry.ts`.*
