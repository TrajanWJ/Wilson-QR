// The single source of truth for a Trajan-QR client brand. Everything that used
// to be hardcoded for Wilson lives here so the same engine ships per client.

export type Hex = `#${string}`;

/** Brand identity colors. */
export interface BrandPalette {
  /** Page background / light surface (Wilson: linen #ECE9E7). */
  surface: Hex;
  /** Primary text / foreground on surface (Wilson: charcoal #2B2B2B; dark themes: white). */
  ink: Hex;
  /** Primary accent / CTAs / hover (Wilson: rust #9D5F36). */
  accent: Hex;
  /** Darker accent for hover (Wilson: #874F2C). */
  accentHover?: Hex;
  /** Secondary accent / overlines (Wilson: taupe #BCA28A). */
  secondary: Hex;
  /** Extra named brand colors offered as QR + mark swatches. */
  extras?: { id: string; label: string; value: Hex }[];
}

/**
 * Neutral surface tokens. Pulled out of the palette so a dark-themed client
 * (e.g. LetMeScale) can invert them. Wilson's values reproduce the original look.
 */
export interface BrandNeutrals {
  /** Top app-bar background (Wilson: charcoal; LetMeScale: near-seamless black). */
  headerBg: Hex;
  /** Text/foreground on the header (Wilson: linen). */
  headerFg: Hex;
  /** Elevated surface: active chip + secondary button (kept distinct from `chip`). */
  strong: Hex;
  /** Text/foreground on `strong` (Wilson: linen). */
  onStrong: Hex;
  /** Hover state for `strong` surfaces. */
  strongHover: Hex;
  card: Hex; // panel + input background (Wilson: #FFFFFF)
  subtle: Hex; // preview backdrop / soft panel (Wilson: #FAF9F8)
  chip: Hex; // inactive chip background (Wilson: #F3F0ED)
  line: Hex; // primary border (Wilson: #D8D2CC)
  lineSoft: Hex; // softer border / panel ring (Wilson: #E3DED8)
  muted: Hex; // muted helper text (Wilson: #8A847E)
  mutedSoft: Hex; // faint labels (Wilson: #A39D97)
  mutedStrong: Hex; // field labels (Wilson: #6B6661)
}

export interface BrandFonts {
  /** Heading family — must be registered in lib/client/fonts.ts. */
  serif: { family: string; cssVar: string };
  /** Body family — must be registered in lib/client/fonts.ts. */
  sans: { family: string; cssVar: string };
}

export interface BrandLogos {
  /** Clean single-color silhouette used as the TINT MASK for the QR center. */
  iconMask: string;
  /** Full-color icon, used when the user picks "Original". */
  iconColor: string;
  /** Light-on-dark icon for the (dark) header. */
  iconLight: string;
  /** Wordmark/lockup for the branded card, on light and dark backgrounds. */
  wordmarkOnLight: string;
  wordmarkOnDark: string;
  /**
   * Fraction (0–1) of the wordmark asset to crop from the top so only the text
   * band renders on the card (the mark is already in the QR center). Wilson: 0.72.
   * Set 0 if the asset is already text-only.
   */
  wordmarkCropTop: number;
}

export type ContentMode = "url" | "wifi" | "vcard" | "raw";
export type DotStyle = "rounded" | "dots" | "classy-rounded" | "square";
export type CornerStyle = "extra-rounded" | "dot" | "square";

export interface QrDefaults {
  dotColor: Hex;
  eyeColor: Hex;
  bgColor: Hex;
  dotStyle: DotStyle;
  cornerStyle: CornerStyle;
  logoEnabled: boolean;
  /** A palette/extras id (or "original") for the center mark tint. */
  logoTint: string;
  /** 0.12–0.35. */
  logoSize: number;
}

export interface CardBackground {
  id: string;
  label: string;
  value: Hex;
  fg: Hex;
}

export interface ContentDefaults {
  primaryUrl: string; // pre-filled URL field + vCard website
  orgName: string; // pre-filled vCard company
  cardCaption: string; // default branded-card caption
  filePrefix: string; // download filename prefix
}

/** Feature flags — gate optional UI per client/tier. */
export interface FeatureFlags {
  brandedCard: boolean;
  logoTinting: boolean;
  transparentBg: boolean;
  svgExport: boolean;
  /** Reserved for future premium tiers (wired as no-ops today). */
  dynamicCodes?: boolean;
  aiArtCode?: boolean;
  bulkCsv?: boolean;
}

export interface ClientConfig {
  /** Stable slug — also the config filename + asset folder name. */
  id: string;
  /** Domains this config serves (for future host-based resolution). */
  domains: string[];
  brandName: string;
  studioTitle: string;
  metaDescription: string;
  footerText: string;

  palette: BrandPalette;
  neutrals: BrandNeutrals;
  fonts: BrandFonts;
  logos: BrandLogos;

  enabledModes: ContentMode[];
  qrDefaults: QrDefaults;
  cardBackgrounds: CardBackground[];
  content: ContentDefaults;
  features: FeatureFlags;
}
