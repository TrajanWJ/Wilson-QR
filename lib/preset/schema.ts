// A Preset captures everything the studio UI lets you configure, so a single
// shareable link reproduces it. Mirrors the qr-generator component state.
// Treat a decoded preset as fully attacker-controlled: every field is clamped,
// enum-checked, hex-validated, or length-capped before use.

import type {
  ContentMode,
  CornerStyle,
  DotStyle,
} from "@/lib/client/types";

export const PRESET_VERSION = 1 as const;

const MAX_STR = 2000; // cap any free-text field that becomes QR content

export interface PresetContent {
  url?: string;
  wifi?: {
    ssid: string;
    password: string;
    encryption: "WPA" | "WEP" | "nopass";
    hidden: boolean;
  };
  vcard?: {
    firstName: string;
    lastName: string;
    org: string;
    title: string;
    phone: string;
    email: string;
    url: string;
  };
  raw?: string;
}

export interface PresetStyle {
  dotColor: string;
  eyeColor: string;
  bgColor: string;
  transparentBg: boolean;
  dotStyle: DotStyle;
  cornerStyle: CornerStyle;
}

export interface PresetLogo {
  enabled: boolean;
  tint: string; // palette/extras id or "original"
  size: number; // 0.12–0.35
}

export interface PresetCard {
  enabled: boolean;
  bgId: string;
  wordmark: boolean;
  caption: string;
}

export interface Preset {
  v: number;
  /** Optional brand lock — selects a client theme (public; grants nothing). */
  clientId?: string;
  meta?: { name?: string };
  mode: ContentMode;
  content: PresetContent;
  style: PresetStyle;
  logo: PresetLogo;
  card: PresetCard;
}

/* ---------- validation helpers ---------- */

const isHexLike = (s: unknown): s is string =>
  typeof s === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s);
const hex = (v: unknown, dflt: string) => (isHexLike(v) ? v : dflt);
const str = (v: unknown, dflt = "") =>
  typeof v === "string" ? v.slice(0, MAX_STR) : dflt;
const bool = (v: unknown, dflt = false) =>
  typeof v === "boolean" ? v : dflt;
const num = (v: unknown, lo: number, hi: number, dflt: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, v))
    : dflt;
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], dflt: T): T =>
  allowed.includes(v as T) ? (v as T) : dflt;

const MODES = ["url", "wifi", "vcard", "raw"] as const;
const DOTS = ["rounded", "dots", "classy-rounded", "square"] as const;
const CORNERS = ["extra-rounded", "dot", "square"] as const;

export function sanitizeClientId(v: unknown): string | undefined {
  return typeof v === "string" && /^[a-z0-9-]{1,32}$/.test(v) ? v : undefined;
}

export type ValidateResult =
  | { ok: true; preset: Preset }
  | { ok: false; reason: "invalid-shape" | "version-too-new" };

export function validatePreset(input: unknown): ValidateResult {
  if (typeof input !== "object" || input === null)
    return { ok: false, reason: "invalid-shape" };
  const o = input as Record<string, unknown>;
  const v = typeof o.v === "number" ? o.v : 0;
  if (v > PRESET_VERSION) return { ok: false, reason: "version-too-new" };
  // (no past versions yet — migrations would slot in here when v < PRESET_VERSION)

  const c = (o.content ?? {}) as Record<string, unknown>;
  const s = (o.style ?? {}) as Record<string, unknown>;
  const l = (o.logo ?? {}) as Record<string, unknown>;
  const k = (o.card ?? {}) as Record<string, unknown>;
  const wifi = (c.wifi ?? {}) as Record<string, unknown>;
  const vcard = (c.vcard ?? {}) as Record<string, unknown>;
  const meta = (o.meta ?? {}) as Record<string, unknown>;

  const preset: Preset = {
    v: PRESET_VERSION,
    clientId: sanitizeClientId(o.clientId),
    meta: typeof meta.name === "string" ? { name: meta.name.slice(0, 80) } : undefined,
    mode: oneOf(o.mode, MODES, "url"),
    content: {
      url: c.url !== undefined ? str(c.url) : undefined,
      wifi:
        c.wifi !== undefined
          ? {
              ssid: str(wifi.ssid),
              password: str(wifi.password),
              encryption: oneOf(
                wifi.encryption,
                ["WPA", "WEP", "nopass"] as const,
                "WPA",
              ),
              hidden: bool(wifi.hidden),
            }
          : undefined,
      vcard:
        c.vcard !== undefined
          ? {
              firstName: str(vcard.firstName),
              lastName: str(vcard.lastName),
              org: str(vcard.org),
              title: str(vcard.title),
              phone: str(vcard.phone),
              email: str(vcard.email),
              url: str(vcard.url),
            }
          : undefined,
      raw: c.raw !== undefined ? str(c.raw) : undefined,
    },
    style: {
      dotColor: hex(s.dotColor, "#000000"),
      eyeColor: hex(s.eyeColor, "#000000"),
      bgColor: hex(s.bgColor, "#FFFFFF"),
      transparentBg: bool(s.transparentBg),
      dotStyle: oneOf(s.dotStyle, DOTS, "rounded") as DotStyle,
      cornerStyle: oneOf(s.cornerStyle, CORNERS, "extra-rounded") as CornerStyle,
    },
    logo: {
      enabled: bool(l.enabled, true),
      // tint is an id (alnum/dash) or "original"
      tint:
        typeof l.tint === "string" && /^[a-z0-9-]{1,24}$/i.test(l.tint)
          ? l.tint
          : "original",
      size: num(l.size, 0.12, 0.35, 0.26),
    },
    card: {
      enabled: bool(k.enabled),
      bgId:
        typeof k.bgId === "string" && /^[a-z0-9-]{1,24}$/i.test(k.bgId)
          ? k.bgId
          : "",
      wordmark: bool(k.wordmark, true),
      caption: str(k.caption, "").slice(0, 120),
    },
  };
  return { ok: true, preset };
}
