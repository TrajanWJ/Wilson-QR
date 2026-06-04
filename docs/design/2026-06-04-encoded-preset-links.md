<!-- Generated 2026-06-04 by the letmescale-brand-and-preset-links workflow. -->

I have sufficient prior art. Here is the design doc.

---

# Trajan-QR — Encoded Client / Preset Parameter (Shareable Preset URLs)

**Status:** Design / implementation-ready
**Stack target:** Next.js 16 (App Router), React 19, TypeScript (strict), fully client-side, no backend/DB
**Goal:** User configures brand + QR style + content defaults → clicks **Share preset** → gets a URL. Opening that URL hydrates the tool pre-configured. Stateless.

---

## 1. Encoding scheme

### Recommendation: `lz-string`'s `compressToEncodedURIComponent` over a *versioned JSON* envelope.

The preset is a small JSON object with repetitive keys (`"foreground"`, `"background"`, `"errorCorrection"`, hex strings, enum-y values). This is exactly the shape LZ-based compression wins on, and `compressToEncodedURIComponent` emits an already-URL-safe alphabet (no `+`/`/`/`=`, no second `encodeURIComponent` pass — which avoids the classic `+`-in-URI bug).

**Tradeoff vs plain base64url:**

| | base64url(JSON) | `compressToEncodedURIComponent` |
|---|---|---|
| Dependency | zero (native `btoa`/`atob` + munge, or `Buffer`) | +1 dep (`lz-string`, ~3kB gzip) |
| Size on small payloads (<150 B JSON) | *smaller* (base64 is ~1.33× the bytes; LZ has dictionary overhead and is ~1.66× per char of its own compressed output) | slightly larger |
| Size on real presets (200 B–1.5 kB JSON, lots of repeated keys) | grows linearly | **30–60% smaller** — repeated keys/hex collapse |
| Readability/debuggability | decodes to literal JSON | opaque |
| Unicode safety | needs care (`btoa` chokes on non-ASCII; must UTF-8 first) | handled internally |

Because preset JSON is repetitive and we want short links even with a branded card + logo settings, **LZ wins on the realistic median case**. We still keep a base64url path as a labeled fallback for the rare "I want to read the payload" / no-dep case, and we **prefix the encoding so the decoder is self-describing**.

### Envelope format

`?p=<scheme-tag><payload>` where the first char tags the scheme:

- `L` → lz-string of versioned JSON (default)
- `B` → base64url of versioned JSON (fallback / debug)

This lets `decodePreset` dispatch without guessing, and lets us add `Z` (e.g. msgpack) later without breaking old links.

> **Why not msgpack?** msgpack shrinks the *value* bytes but still needs a base64url pass for URL safety, and gains little once LZ has already deduped the repeated string keys. Not worth the extra dependency + binary-debugging cost for a payload this small. Reconsider only if presets grow to embed raster logo data (see §5).

```ts
// lib/preset/codec.ts
import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import type { Preset } from "./schema";
import { PRESET_VERSION, validatePreset } from "./schema";

const SCHEME_LZ = "L";
const SCHEME_B64 = "B";

/** base64url helpers (browser-safe, UTF-8 aware) */
function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePreset(
  preset: Preset,
  opts: { scheme?: "lz" | "b64" } = {}
): string {
  // Always stamp the current version onto the envelope at encode time.
  const stamped: Preset = { ...preset, v: PRESET_VERSION };
  const json = JSON.stringify(stamped);
  if (opts.scheme === "b64") return SCHEME_B64 + toBase64Url(json);
  return SCHEME_LZ + compressToEncodedURIComponent(json);
}

export type DecodeResult =
  | { ok: true; preset: Preset; migrated: boolean }
  | { ok: false; reason: "empty" | "corrupt" | "unsupported-scheme" | "invalid-shape" | "version-too-new" };

export function decodePreset(raw: string | null | undefined): DecodeResult {
  if (!raw) return { ok: false, reason: "empty" };
  const scheme = raw[0];
  const body = raw.slice(1);

  let json: string | null = null;
  try {
    if (scheme === SCHEME_LZ) json = decompressFromEncodedURIComponent(body);
    else if (scheme === SCHEME_B64) json = fromBase64Url(body);
    else return { ok: false, reason: "unsupported-scheme" };
  } catch {
    return { ok: false, reason: "corrupt" };
  }
  if (!json) return { ok: false, reason: "corrupt" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, reason: "corrupt" };
  }

  return validatePreset(parsed); // owns version migration + shape checks (§2, §6)
}
```

---

## 2. Preset schema (versioned)

Design rules:
- **Flat-ish, short keys are fine** but readability > a few bytes (LZ recovers most of it). Use clear keys.
- Every encodable subsystem is a sub-object so we can validate/migrate per section.
- One required envelope field: `v` (schema version number).

```ts
// lib/preset/schema.ts
export const PRESET_VERSION = 1 as const;

export type ContentMode = "url" | "text" | "email" | "wifi" | "vcard" | "sms" | "tel";

export interface ContentDefaults {
  mode: ContentMode;
  /** Per-mode values. Only the active mode's fields are meaningful, but we
   *  keep whatever the user filled so switching modes in the recipient app
   *  doesn't lose their typing. Sensitive-ish fields are still allowed here
   *  ONLY because the user explicitly chose to share them (see "NEVER encode"). */
  values: Partial<{
    url: string;
    text: string;
    email: { to: string; subject?: string; body?: string };
    wifi: { ssid: string; password?: string; encryption: "WPA" | "WEP" | "nopass"; hidden?: boolean };
    vcard: { firstName?: string; lastName?: string; org?: string; phone?: string; email?: string; url?: string };
    sms: { number: string; message?: string };
    tel: { number: string };
  }>;
}

export interface QrStyle {
  fg: string;              // "#2B2B2B"
  bg: string;              // "#FFFFFF"
  errorCorrection: "L" | "M" | "Q" | "H";
  margin: number;          // quiet zone, modules
  dotStyle: "square" | "rounded" | "dots" | "classy";
  cornerStyle: "square" | "rounded" | "dot";
  gradient?: { type: "linear" | "radial"; from: string; to: string; rotation?: number };
}

export interface CenterLogo {
  enabled: boolean;
  /** Reference, NOT bytes, by default. Either a known asset id from the app's
   *  bundled set, or an https URL the recipient can fetch. Raw data URIs are
   *  gated behind the large-payload fallback (§5). */
  source: { kind: "asset"; id: string } | { kind: "url"; href: string } | { kind: "none" };
  sizeRatio: number;       // 0..0.3 of QR width
  padding: number;
  background?: string;     // backing chip color
  excavate: boolean;       // clear modules behind logo
}

export interface BrandedCard {
  enabled: boolean;
  layout: "card-bottom" | "card-side" | "poster";
  headline?: string;
  subline?: string;
  cardBg: string;
  textColor: string;
  accent: string;
  showCaption: boolean;
  fontPair?: "playfair-worksans" | "system" | "mono";
}

export interface Preset {
  v: number;               // schema version (envelope)
  /** Optional brand lock. If present, recipient app loads this client's brand
   *  theme and (optionally) restricts edits. Mirrors a ?c= short code. */
  clientId?: string;
  meta?: { name?: string; createdAt?: number }; // label shown in "applied preset" chip; createdAt is informational only
  content: ContentDefaults;
  style: QrStyle;
  logo: CenterLogo;
  card: BrandedCard;
}
```

### What must NEVER be encoded
- **Secrets / credentials of the operator** — API keys, signing secrets, anything that isn't the user's own shareable content. (The tool is client-side and has none server-side, but this is the rule if any are ever introduced.)
- **PII the sharer didn't deliberately enter as QR content.** Anything in `content.values` is there because the user typed it as the QR payload and chose to share — that's fine. Do not auto-pull anything else (clipboard, geolocation, account email).
- **Auth/session tokens, feature-flag overrides, admin/debug switches.** A preset must never be able to elevate the recipient's app (`?c=` only selects a *public* brand theme; it grants nothing).
- **Large binary blobs by default** — embedded logo/image bytes as data URIs. Allowed only via the explicit oversize fallback in §5, never silently.
- **Absolute internal URLs / non-public asset paths.**

Treat `?p=` as **fully attacker-controlled input**: validate shape, clamp every numeric/enum, and sanitize before rendering (esp. `headline`/`subline`/`text` → never `dangerouslySetInnerHTML`; `logo.source.url` must be `https:` only).

```ts
// lib/preset/schema.ts (validation + migration)
import type { DecodeResult } from "./codec";

const isHex = (s: unknown): s is string =>
  typeof s === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s);
const clamp = (n: unknown, lo: number, hi: number, dflt: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt;
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], dflt: T): T =>
  allowed.includes(v as T) ? (v as T) : dflt;

export function validatePreset(input: unknown): DecodeResult {
  if (typeof input !== "object" || input === null) return { ok: false, reason: "invalid-shape" };
  const raw = input as Record<string, unknown>;

  const v = typeof raw.v === "number" ? raw.v : 0;
  if (v > PRESET_VERSION) return { ok: false, reason: "version-too-new" };

  // ---- migrations: bring v<PRESET_VERSION up to current (§6) ----
  let migrated = false;
  let working = raw;
  if (v < PRESET_VERSION) {
    working = migrate(working, v); // pure function, see §6
    migrated = true;
  }

  // ---- defensive normalization (clamp/sanitize every field) ----
  const safe: Preset = {
    v: PRESET_VERSION,
    clientId: typeof working.clientId === "string" ? sanitizeClientId(working.clientId) : undefined,
    meta: typeof working.meta === "object" && working.meta ? (working.meta as Preset["meta"]) : undefined,
    content: normalizeContent(working.content),
    style: normalizeStyle(working.style),
    logo: normalizeLogo(working.logo),
    card: normalizeCard(working.card),
  };
  return { ok: true, preset: safe, migrated };
}

function normalizeStyle(s: unknown): Preset["style"] {
  const o = (typeof s === "object" && s ? s : {}) as Record<string, unknown>;
  return {
    fg: isHex(o.fg) ? o.fg : "#000000",
    bg: isHex(o.bg) ? o.bg : "#FFFFFF",
    errorCorrection: oneOf(o.errorCorrection, ["L", "M", "Q", "H"] as const, "M"),
    margin: clamp(o.margin, 0, 16, 4),
    dotStyle: oneOf(o.dotStyle, ["square", "rounded", "dots", "classy"] as const, "square"),
    cornerStyle: oneOf(o.cornerStyle, ["square", "rounded", "dot"] as const, "square"),
    gradient:
      typeof o.gradient === "object" && o.gradient && isHex((o.gradient as any).from)
        ? {
            type: oneOf((o.gradient as any).type, ["linear", "radial"] as const, "linear"),
            from: (o.gradient as any).from,
            to: isHex((o.gradient as any).to) ? (o.gradient as any).to : "#000000",
            rotation: clamp((o.gradient as any).rotation, 0, 360, 0),
          }
        : undefined,
  };
}
// normalizeContent / normalizeLogo / normalizeCard follow the same clamp-everything pattern.
// sanitizeClientId: /^[a-z0-9-]{1,32}$/ or drop it.
```

---

## 3. How the recipient app reads it (Next.js App Router)

Decoding must happen **on the client** (`lz-string`, `TextDecoder`, sanitization), and it must hydrate the editor's initial state *before first paint of the canvas* to avoid a flash of default → preset.

### Pattern: server reads `searchParams`, passes raw string down; a client boundary decodes once.

```tsx
// app/page.tsx  (Server Component)
import { Suspense } from "react";
import { QrStudio } from "@/components/qr-studio";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ p?: string; c?: string }>; // Next.js 16: searchParams is async
}) {
  const sp = await searchParams;
  // Do NOT decode here — decoding needs browser APIs + must run client-side.
  return (
    <Suspense fallback={null}>
      <QrStudio rawPreset={sp.p ?? null} clientParam={sp.c ?? null} />
    </Suspense>
  );
}
```

```tsx
// components/qr-studio.tsx  ("use client")
"use client";
import { useMemo, useState, useEffect } from "react";
import { decodePreset } from "@/lib/preset/codec";
import { resolveClient } from "@/lib/preset/clients";
import { DEFAULT_PRESET, type Preset } from "@/lib/preset/schema";
import { useToast } from "@/components/ui/use-toast";

export function QrStudio({ rawPreset, clientParam }: { rawPreset: string | null; clientParam: string | null }) {
  const { toast } = useToast();

  // Decode exactly once, synchronously, from the prop captured at mount.
  const initial = useMemo(() => {
    const result = decodePreset(rawPreset);
    if (result.ok) {
      // clientId precedence: preset.clientId wins, else ?c= param (§4)
      const clientId = result.preset.clientId ?? clientParam ?? undefined;
      return { preset: { ...result.preset, clientId }, applied: true as const, result };
    }
    // Bad/old/empty payload → fall back to defaults, optionally brand by ?c=
    return {
      preset: { ...DEFAULT_PRESET, clientId: clientParam ?? undefined },
      applied: false as const,
      result,
    };
  }, [rawPreset, clientParam]);

  const [preset, setPreset] = useState<Preset>(initial.preset);
  const brand = useMemo(() => resolveClient(preset.clientId), [preset.clientId]);
  const [appliedLabel] = useState<string | null>(
    initial.applied ? (initial.preset.meta?.name ?? "Shared preset") : null
  );

  // Graceful failure surfacing (only when a payload was actually present)
  useEffect(() => {
    if (rawPreset && !initial.applied) {
      const why = !initial.result.ok ? initial.result.reason : "unknown";
      toast({
        title:
          why === "version-too-new"
            ? "This preset link is from a newer version"
            : "Couldn't read that preset link",
        description:
          why === "version-too-new"
            ? "Showing defaults. Update the app, or ask the sender for a new link."
            : "The link looked corrupted, so we loaded defaults.",
        variant: "warning",
      });
    }
  }, [rawPreset, initial, toast]);

  return (
    <ThemeProvider brand={brand}>
      {appliedLabel && <AppliedPresetChip label={appliedLabel} onClear={() => clearPresetFromUrl()} />}
      <Editor preset={preset} onChange={setPreset} brand={brand} />
    </ThemeProvider>
  );
}
```

Key points:
- **Decode under `useMemo` keyed on the raw prop** → runs once, deterministic, no effect race.
- **Never throw to the user.** `decodePreset` returns a tagged result; the studio always renders, falling back to `DEFAULT_PRESET`.
- **Version mismatch is explicit**: `version-too-new` (recipient app older than the link) → warn + defaults; `v < current` → silently migrated (§6).
- The decoded `?p=` is treated as initial state only. Once the user edits, it's normal local state; we optionally strip `?p=` from the URL after applying (see §4 chip "Clear").

---

## 4. UX

### "Share preset link" button + copy

```tsx
// components/share-preset-button.tsx ("use client")
"use client";
import { useState } from "react";
import { encodePreset } from "@/lib/preset/codec";
import { buildShareUrl } from "@/lib/preset/url"; // see below
import type { Preset } from "@/lib/preset/schema";

export function SharePresetButton({ preset }: { preset: Preset }) {
  const [copied, setCopied] = useState(false);
  const [oversize, setOversize] = useState(false);

  async function onShare() {
    const { url, tooLong } = buildShareUrl(preset);
    setOversize(tooLong);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked (insecure ctx / permissions) → reveal a selectable field
      promptManualCopy(url);
    }
    // Web Share API on mobile, if available
    if (navigator.share) navigator.share({ url, title: "QR preset" }).catch(() => {});
  }

  return (
    <div>
      <button onClick={onShare} className="...">
        {copied ? "Copied!" : "Share preset link"}
      </button>
      {oversize && <p className="text-xs text-amber-700">This preset is large — see fallback options.</p>}
    </div>
  );
}
```

### "Applied preset" indicator
A dismissible chip near the editor header: **"Preset applied: ‹name›"** with a **Clear** action that resets to defaults *and* strips `?p=` (via `history.replaceState`, no reload) so the user isn't stuck editing inside someone else's preset and re-sharing it accidentally. If a `clientId` brand-lock is active, show a second chip: **"Brand: ‹Client›"**.

### Composing brand vs style preset: `?c=` vs folding `clientId` into `?p=`

| Approach | Pros | Cons |
|---|---|---|
| **Two params** `?c=letmescale&p=<style>` | brand code is short, human-shareable, memorable, and reusable across many presets; brand can be set *without* any preset; clean separation of "who" vs "how" | two things to keep in sync; `?p=` can also carry a `clientId`, creating a precedence question |
| **One param** (`clientId` inside the preset only) | single source of truth; impossible to desync; one thing to copy | every brand share requires generating a full preset blob even when you only want "open in LetMeScale brand"; not human-typable |

**Recommendation: support both, with a clear precedence rule.**
- Keep `?c=<clientId>` as a **first-class, human-friendly brand selector** (great for "just open the tool in our brand" links, marketing, business cards).
- Allow `?p=` to **optionally embed `clientId`** so a fully self-contained preset can lock its brand without a second param.
- **Precedence:** `preset.clientId` (inside `?p=`) **wins** over `?c=`. Rationale: a self-contained preset is the more specific, more intentional artifact; `?c=` is the loose default. This is implemented in §3 (`result.preset.clientId ?? clientParam`).
- `resolveClient(clientId)` looks up a **static, in-bundle brand registry** (`lib/preset/clients.ts`) — never network, never trust arbitrary theme data from the URL. Unknown `clientId` → fall back to the default Trajan-QR brand (don't error).

```ts
// lib/preset/url.ts
import { encodePreset } from "./codec";
import type { Preset } from "./schema";

const MAX_URL = 2000; // conservative cross-client cap (§5)

export function buildShareUrl(preset: Preset, base = location.origin + location.pathname) {
  const lz = encodePreset(preset, { scheme: "lz" });
  const params = new URLSearchParams();
  // If brand is folded into the preset, we don't also emit ?c= (avoid redundancy).
  if (preset.clientId) {
    // option: also emit ?c= for human-skimmability — but keep ?p= authoritative.
    params.set("c", preset.clientId);
  }
  params.set("p", lz);
  const url = `${base}?${params.toString()}`;
  return { url, encoded: lz, tooLong: url.length > MAX_URL };
}
```

---

## 5. URL length limits + oversize fallback

**Budget.** Browsers/Next handle very long URLs, but real-world breakage comes from: Safari/older browsers (~64k but flaky), QR codes *of the share link itself* (lower is better), messaging apps that truncate, and some CDNs/proxies (~8k headers). **Target ≤ 2,000 chars** for "universally safe", warn past it. A typical full preset (style + logo-by-reference + branded card text) compresses to ~250–600 chars with `compressToEncodedURIComponent` — comfortably under budget. The only thing that blows it up is an **embedded data-URI logo**.

**Tiered fallback when `tooLong`:**
1. **Strip the heavy part first.** If `logo.source.kind === "url"` is available, prefer it over data URIs. If a data URI is the only option and it's the cause, offer: *"Share without embedded logo"* (downgrade `logo.source` to an `asset`/`url`/`none`) → re-encode, almost always fits.
2. **Switch scheme** (rarely helps if already LZ; offered only for the debug `b64` case).
3. **Last resort — "Copy preset file" / paste-import.** Since there's no backend, offer a **`.trqr.json` download** of the preset and an **"Import preset" paste box** in the app. The shared artifact becomes a small file instead of a URL. (A future optional integration could POST to a paste-bin-style service and share a short URL, but that breaks the stateless guarantee, so it stays out of scope / opt-in only.)

```ts
export function shareWithFallback(preset: Preset) {
  const first = buildShareUrl(preset);
  if (!first.tooLong) return { kind: "url" as const, ...first };

  // try dropping embedded logo bytes
  if (preset.logo.source.kind === "url" && preset.logo.source.href.startsWith("data:")) {
    const lite = { ...preset, logo: { ...preset.logo, source: { kind: "none" } as const } };
    const retry = buildShareUrl(lite);
    if (!retry.tooLong) return { kind: "url-lite" as const, ...retry, note: "Logo image omitted from link." };
  }
  return { kind: "file" as const, json: JSON.stringify(preset) }; // offer download + import
}
```

---

## 6. Versioning & forward-compat

- **`v` is a monotonically increasing integer** stamped at encode time (`PRESET_VERSION`). It lives in the envelope JSON, *and* the scheme tag (`L`/`B`) versions the transport independently.
- **Reading older links (`v < current`): migrate forward.** A pure `migrate(raw, fromVersion)` walks each version step, adding new fields with safe defaults. Migrations never throw; unknown extra fields are ignored (normalization re-derives a clean object).
- **Reading newer links (`v > current`): refuse gracefully.** Return `version-too-new` → defaults + "ask for a new link / update the app" toast. Never half-apply a structure you don't understand.
- **Additive-only changes are free** (new optional field): bump nothing, old links still decode, new field gets its default. Bump `v` only for **breaking shape changes** (rename/remove/retype) so migration has a hook.
- **Don't reorder/repurpose enum values** across versions — append. Old links carry old values; clamping maps unknowns to a default rather than misinterpreting.
- **Scheme extensibility:** new transports (e.g. msgpack `Z`) are added as new tag chars; `decodePreset` dispatches on the tag, so old `L`/`B` links keep working forever.

```ts
// lib/preset/migrate.ts
export function migrate(raw: Record<string, unknown>, from: number): Record<string, unknown> {
  let p = { ...raw };
  // v0 -> v1: example — earlier links had `color`/`bgColor` flat on root.
  if (from < 1) {
    const anyP = p as any;
    p = {
      ...p,
      style: {
        ...(typeof anyP.style === "object" ? anyP.style : {}),
        fg: anyP.color ?? anyP.style?.fg,
        bg: anyP.bgColor ?? anyP.style?.bg,
      },
    };
  }
  // future: if (from < 2) { ... }
  return { ...p, v: PRESET_VERSION };
}
```

---

## Summary of decisions
- **Encoding:** `lz-string.compressToEncodedURIComponent` of versioned JSON, scheme-tagged (`L`), with a base64url (`B`) debug/no-dep fallback. ~30–60% shorter than base64 on real presets; URL-safe with no double-encoding.
- **Schema:** versioned `Preset` (`v`, optional `clientId`, `meta`, `content`, `style`, `logo`, `card`). Logos by **reference** by default. Never encode secrets, session/auth, debug flags, non-content PII, or (silently) binary blobs. Treat `?p=` as hostile input — clamp/sanitize everything.
- **Read path:** server passes raw `?p=`/`?c=` strings to a `"use client"` boundary; decode once in `useMemo`; always render with `DEFAULT_PRESET` fallback; explicit `version-too-new` handling.
- **Brand vs style:** support both `?c=` (human brand code) and folded `clientId`; **`preset.clientId` wins**. Brand resolved from a static in-bundle registry only.
- **Length:** target ≤2000 chars, warn beyond; fallbacks = drop embedded logo → file download / paste-import.
- **Versioning:** integer `v`, forward-migrate older, gracefully refuse newer, additive changes free, scheme tag for transport evolution.

**Files this introduces:** `lib/preset/schema.ts`, `lib/preset/codec.ts`, `lib/preset/migrate.ts`, `lib/preset/url.ts`, `lib/preset/clients.ts`, `components/qr-studio.tsx`, `components/share-preset-button.tsx`, `components/applied-preset-chip.tsx`.

Sources:
- [lz-string (pieroxy.net)](https://pieroxy.net/blog/pages/lz-string/index.html)
- [lz-string compressToEncodedURIComponent + URI-safety issue #50](https://github.com/pieroxy/lz-string/issues/50)
- [Persisting and sharing app state — Local/URL/Beyond (dev.to)](https://dev.to/prabhu66/persisting-and-sharing-your-applications-state-local-url-and-beyond-4527)
- [nuqs — type-safe URL search param state for Next.js App Router](https://nuqs.dev/)
- [Next.js useSearchParams reference](https://nextjs.org/docs/app/api-reference/functions/use-search-params)