// User-defined brand profiles, created in-browser via the profile editor and
// persisted to localStorage (the app has no backend — see README). A lightweight
// `CustomProfileDraft` holds only what a person edits; `buildClientConfig`
// expands it into the full ClientConfig the rest of the app already understands.

import type { BrandNeutrals, ClientConfig, Hex } from "./types";

const STORE_KEY = "qr-custom-clients-v1";
/** Fired on the window whenever the custom store changes (same-tab listeners). */
export const CUSTOM_CHANGED_EVENT = "qr-custom-changed";

export type ThemeKind = "light" | "dark";

export interface CustomProfileDraft {
  id: string;
  brandName: string;
  studioTitle: string;
  footerText: string;
  theme: ThemeKind;
  fontId: string;
  colors: { accent: string; ink: string; surface: string; secondary: string };
  content: { primaryUrl: string; cardCaption: string };
  assets: {
    mark?: string; // data URL — header icon + QR centre mark/tint source
    markUploaded?: boolean;
    wordmarkLight?: string; // data URL — dark text, for light cards
    wordmarkDark?: string; // data URL — light text, for dark cards
    wordmarkUploaded?: boolean;
  };
}

/** Registered font pairings (must reference fonts already loaded in fonts.ts). */
export const FONT_PAIRS: Record<
  string,
  { label: string; serif: { family: string; cssVar: string }; sans: { family: string; cssVar: string } }
> = {
  classic: {
    label: "Classic",
    serif: { family: "Playfair Display", cssVar: "--font-playfair" },
    sans: { family: "Work Sans", cssVar: "--font-work-sans" },
  },
  sharp: {
    label: "Sharp",
    serif: { family: "General Sans", cssVar: "--font-general-sans" },
    sans: { family: "Outfit", cssVar: "--font-outfit" },
  },
  editorial: {
    label: "Editorial",
    serif: { family: "Playfair Display", cssVar: "--font-playfair" },
    sans: { family: "Outfit", cssVar: "--font-outfit" },
  },
};

/* ---------------- storage ---------------- */

export function loadDrafts(): CustomProfileDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const arr = raw ? (JSON.parse(raw) as CustomProfileDraft[]) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveDrafts(drafts: CustomProfileDraft[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORE_KEY, JSON.stringify(drafts));
  window.dispatchEvent(new Event(CUSTOM_CHANGED_EVENT));
}

/** Insert or replace a draft by id, then persist. */
export function upsertDraft(draft: CustomProfileDraft) {
  const drafts = loadDrafts();
  const i = drafts.findIndex((d) => d.id === draft.id);
  if (i >= 0) drafts[i] = draft;
  else drafts.push(draft);
  saveDrafts(drafts);
}

export function deleteDraft(id: string) {
  saveDrafts(loadDrafts().filter((d) => d.id !== id));
}

export function listCustomConfigs(): ClientConfig[] {
  return loadDrafts().map(buildClientConfig);
}

export function getCustomConfig(id: string | undefined): ClientConfig | undefined {
  if (!id) return undefined;
  const draft = loadDrafts().find((d) => d.id === id);
  return draft ? buildClientConfig(draft) : undefined;
}

export function blankDraft(): CustomProfileDraft {
  return {
    id: `custom-${Date.now().toString(36)}`,
    brandName: "",
    studioTitle: "QR Studio",
    footerText: "",
    theme: "light",
    fontId: "classic",
    colors: { accent: "#2F6FED", ink: "#1B1B1F", surface: "#F4F5F7", secondary: "#8A8F98" },
    content: { primaryUrl: "", cardCaption: "Scan to connect" },
    assets: {},
  };
}

/* ---------------- import / export / duplicate ---------------- */

const EXPORT_KIND = "trajan-qr-profile";

/** Serialize a draft to a portable JSON string (logos travel as data URLs). */
export function serializeDraft(draft: CustomProfileDraft): string {
  return JSON.stringify({ kind: EXPORT_KIND, v: 1, profile: draft }, null, 2);
}

/** Parse an exported profile, tolerating a bare draft. Returns a fresh-id draft. */
export function parseDraft(json: string): CustomProfileDraft | null {
  let obj: unknown;
  try {
    obj = JSON.parse(json);
  } catch {
    return null;
  }
  const raw = (obj as { profile?: unknown })?.profile ?? obj;
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Partial<CustomProfileDraft>;
  if (!p.colors || typeof p.colors !== "object") return null;
  const base = blankDraft();
  return {
    ...base,
    ...p,
    id: `custom-${Date.now().toString(36)}`,
    colors: { ...base.colors, ...p.colors },
    content: { ...base.content, ...(p.content ?? {}) },
    assets: { ...(p.assets ?? {}) },
  };
}

/** Seed a new draft from an existing (built-in or custom) ClientConfig. */
export function draftFromConfig(cfg: ClientConfig): CustomProfileDraft {
  const fontId =
    Object.entries(FONT_PAIRS).find(
      ([, p]) => p.serif.family === cfg.fonts.serif.family && p.sans.family === cfg.fonts.sans.family,
    )?.[0] ?? "classic";
  return {
    id: `custom-${Date.now().toString(36)}`,
    brandName: `${cfg.brandName} copy`,
    studioTitle: cfg.studioTitle,
    footerText: cfg.footerText,
    theme: isDarkColor(cfg.palette.surface) ? "dark" : "light",
    fontId,
    colors: {
      accent: cfg.palette.accent,
      ink: cfg.palette.ink,
      surface: cfg.palette.surface,
      secondary: cfg.palette.secondary,
    },
    content: { primaryUrl: cfg.content.primaryUrl, cardCaption: cfg.content.cardCaption },
    assets: {
      mark: cfg.logos.iconLight,
      markUploaded: true,
      wordmarkLight: cfg.logos.wordmarkOnLight,
      wordmarkDark: cfg.logos.wordmarkOnDark,
      wordmarkUploaded: true,
    },
  };
}

/* ---------------- config builder ---------------- */

export function buildClientConfig(draft: CustomProfileDraft): ClientConfig {
  const surface = draft.colors.surface as Hex;
  const ink = draft.colors.ink as Hex;
  const accent = draft.colors.accent as Hex;
  const secondary = draft.colors.secondary as Hex;
  const dark = draft.theme === "dark";
  const fonts = FONT_PAIRS[draft.fontId] ?? FONT_PAIRS.classic;
  const n = dark ? darkNeutrals(surface, ink) : lightNeutrals(surface, ink);

  const mark = draft.assets.mark ?? "";
  const wmLight = draft.assets.wordmarkLight ?? mark;
  const wmDark = draft.assets.wordmarkDark ?? mark;

  const cardBackgrounds = dedupeCards([
    { id: "brand", label: "Brand", value: surface, fg: ink },
    { id: "white", label: "White", value: "#FFFFFF" as Hex, fg: "#1A1A1A" as Hex },
    { id: "ink", label: dark ? "Light" : "Dark", value: ink, fg: surface },
  ]);

  return {
    id: draft.id,
    domains: [],
    brandName: draft.brandName || "Custom Brand",
    studioTitle: draft.studioTitle || "QR Studio",
    metaDescription: `On-brand QR codes for ${draft.brandName || "your brand"}.`,
    footerText: draft.footerText || draft.brandName || "Custom QR Studio",
    palette: {
      surface,
      ink,
      accent,
      accentHover: shade(accent, dark ? 0.12 : -0.15),
      secondary,
      extras: [],
    },
    neutrals: n,
    fonts: { serif: fonts.serif, sans: fonts.sans },
    logos: {
      iconMask: mark,
      iconColor: mark,
      iconLight: mark,
      wordmarkOnLight: wmLight,
      wordmarkOnDark: wmDark,
      wordmarkCropTop: 0,
    },
    enabledModes: ["url", "wifi", "vcard", "raw"],
    qrDefaults: {
      dotColor: ink,
      eyeColor: accent,
      bgColor: dark ? surface : ("#FFFFFF" as Hex),
      dotStyle: "rounded",
      cornerStyle: "extra-rounded",
      logoEnabled: !!mark,
      logoTint: "ink",
      logoSize: 0.26,
    },
    cardBackgrounds,
    content: {
      primaryUrl: draft.content.primaryUrl || "example.com",
      orgName: draft.brandName || "Custom Brand",
      cardCaption: draft.content.cardCaption || "Scan to connect",
      filePrefix: slug(draft.brandName || "custom"),
    },
    features: {
      brandedCard: true,
      logoTinting: true,
      transparentBg: true,
      svgExport: true,
      dynamicCodes: false,
      aiArtCode: false,
      bulkCsv: false,
    },
  };
}

function dedupeCards(cards: { id: string; label: string; value: Hex; fg: Hex }[]) {
  const seen = new Set<string>();
  return cards.filter((c) => {
    const k = c.value.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function lightNeutrals(surface: Hex, ink: Hex): BrandNeutrals {
  return {
    headerBg: ink,
    headerFg: surface,
    strong: ink,
    onStrong: surface,
    strongHover: shade(ink, -0.25),
    card: "#FFFFFF" as Hex,
    subtle: mix(surface, "#FFFFFF", 0.55),
    chip: mix(surface, "#FFFFFF", 0.3),
    line: mix(surface, ink, 0.16),
    lineSoft: mix(surface, ink, 0.09),
    muted: mix(ink, surface, 0.42),
    mutedSoft: mix(ink, surface, 0.58),
    mutedStrong: mix(ink, surface, 0.26),
  };
}

function darkNeutrals(surface: Hex, ink: Hex): BrandNeutrals {
  return {
    headerBg: mix(surface, "#000000", 0.18),
    headerFg: ink,
    strong: mix(surface, "#FFFFFF", 0.16),
    onStrong: "#FFFFFF" as Hex,
    strongHover: mix(surface, "#FFFFFF", 0.24),
    card: mix(surface, "#FFFFFF", 0.05),
    subtle: mix(surface, "#000000", 0.4),
    chip: mix(surface, "#FFFFFF", 0.09),
    line: mix(surface, "#FFFFFF", 0.14),
    lineSoft: mix(surface, "#FFFFFF", 0.1),
    muted: mix(ink, surface, 0.4),
    mutedSoft: mix(ink, surface, 0.62),
    mutedStrong: mix(ink, surface, 0.22),
  };
}

/* ---------------- asset generators (browser-only) ---------------- */

const FALLBACK_HEX = "#1B1B1F";

/** A clean monogram from the brand initials, on a transparent square. */
export function generateMonogram(name: string, fg: string): string {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "QR";
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = fg || FALLBACK_HEX;
  ctx.font = `700 ${Math.round(size * (initials.length > 1 ? 0.46 : 0.6))}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, size / 2, size / 2 + size * 0.04);
  return canvas.toDataURL("image/png");
}

/** A text wordmark (transparent background) for the branded card. */
export function generateWordmark(name: string, color: string): string {
  const text = (name || "Custom Brand").trim();
  const fontPx = 120;
  const measure = document.createElement("canvas").getContext("2d")!;
  measure.font = `700 ${fontPx}px ui-sans-serif, system-ui, sans-serif`;
  const w = Math.ceil(measure.measureText(text).width) + fontPx;
  const h = Math.round(fontPx * 1.5);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.font = `700 ${fontPx}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
  return canvas.toDataURL("image/png");
}

/** Read an uploaded image, downscaling to keep localStorage small. Keeps alpha. */
export function imageFileToDataUrl(file: File, maxDim = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/** Fill any missing/auto assets from the current name + colours, then persist. */
export function withGeneratedAssets(draft: CustomProfileDraft): CustomProfileDraft {
  const assets = { ...draft.assets };
  if (!assets.markUploaded) assets.mark = generateMonogram(draft.brandName, draft.colors.ink);
  if (!assets.wordmarkUploaded) {
    assets.wordmarkLight = generateWordmark(draft.brandName, "#16161A");
    assets.wordmarkDark = generateWordmark(draft.brandName, "#FAFAFA");
  }
  return { ...draft, assets };
}

/* ---------------- colour utils ---------------- */

function parse(hex: string): { r: number; g: number; b: number } {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return { r: 27, g: 27, b: 31 };
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function toHex(r: number, g: number, b: number): Hex {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Linear blend: t=0 → a, t=1 → b. */
function mix(a: string, b: string, t: number): Hex {
  const x = parse(a);
  const y = parse(b);
  return toHex(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t);
}

/** Lighten (amt>0) or darken (amt<0) toward white/black. */
function shade(hex: string, amt: number): Hex {
  return mix(hex, amt < 0 ? "#000000" : "#FFFFFF", Math.abs(amt));
}

export function isDarkColor(hex: string): boolean {
  const { r, g, b } = parse(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

function slug(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "custom"
  );
}
