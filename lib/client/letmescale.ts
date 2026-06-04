import type { ClientConfig } from "./types";

// LetMeScale — "Attention Is Leverage." Monochrome glass, void black, surgical
// red used ONLY as punctuation (the finder eyes + the mark peak), never as a
// fill. Red uses the muted #991B1B from the authoritative design docs, not the
// brighter shipped landing CSS. Adapted to the canonical ClientConfig shape.
//
// NOTE: no standalone logo asset exists for LetMeScale (the brand mark is a text
// wordmark). The mark here is an original "ascending bars / scale-up" placeholder
// (public/clients/letmescale/mark*.svg) and the wordmark SVGs use a system bold
// face — recreate both in General Sans before final client handoff.
export const letmescale: ClientConfig = {
  id: "letmescale",
  domains: ["qr.letmescale.com", "letmescale.com"],
  brandName: "LetMeScale",
  studioTitle: "QR Studio",
  metaDescription:
    "On-brand QR codes for LetMeScale — clinical, monochrome, surgical.",
  footerText: "Attention is leverage · LetMeScale",

  palette: {
    surface: "#000000", // void black page (matches the logo background)
    ink: "#FAFAFA", // primary text — soft white (logo white is #FCFCFC)
    accent: "#CB2026", // logo red — bright sample (default)
    accentHover: "#A81A1F", // a step darker for hover/press
    secondary: "#7C7C7C", // muted graphite for overlines / neutral swatch
    extras: [
      // Both measured logo reds offered as swatches (accent above is #CB2026).
      { id: "red-exact", label: "Logo red (exact)", value: "#C6211D" },
      { id: "red-bright", label: "Logo red (bright)", value: "#CB2026" },
    ],
  },
  neutrals: {
    headerBg: "#0A0A0A", // near-seamless void header (border provides the edge)
    headerFg: "#FAFAFA",
    strong: "#2A2A2A", // elevated active chip / secondary button (distinct from chip)
    onStrong: "#FFFFFF",
    strongHover: "#383838",
    card: "#0B0B0B", // panels — a hair above pure black
    subtle: "#050505", // preview backdrop — the code floats on near-black
    chip: "#161616", // inactive chips
    line: "#242424", // borders
    lineSoft: "#1A1A1A",
    muted: "#8C8C8C", // helper text
    mutedSoft: "#565656", // faint labels
    mutedStrong: "#B4B4B4", // field labels (bright enough to read on black)
  },
  fonts: {
    serif: { family: "General Sans", cssVar: "--font-general-sans" },
    sans: { family: "Outfit", cssVar: "--font-outfit" },
  },
  logos: {
    // Real "lms." mark — black keyed to transparent from the supplied logo
    // (white "lms" + red period + red underline). Used as-is for "Original" and
    // header; the same file tints to a solid color via the canvas mask path.
    iconMask: "/clients/letmescale/lms-mark.png",
    iconColor: "/clients/letmescale/lms-mark.png",
    iconLight: "/clients/letmescale/lms-mark.png",
    wordmarkOnLight: "/clients/letmescale/wordmark-light.svg",
    wordmarkOnDark: "/clients/letmescale/wordmark-dark.svg",
    wordmarkCropTop: 0, // wordmark assets are text-only
  },

  enabledModes: ["url", "vcard", "raw", "wifi"],
  qrDefaults: {
    dotColor: "#FFFFFF", // white modules on void black — clinical precision
    eyeColor: "#CB2026", // logo red on the three finder eyes (matches the mark)
    bgColor: "#000000",
    dotStyle: "square", // terminal-precise, not playful
    cornerStyle: "square",
    logoEnabled: true,
    logoTint: "original", // real "lms." mark — white + red, as supplied
    logoSize: 0.3, // mark is wide/short, so a larger width reads well
  },
  cardBackgrounds: [
    { id: "void", label: "Void", value: "#000000", fg: "#FAFAFA" },
    { id: "graphite", label: "Graphite", value: "#0B0B0B", fg: "#FAFAFA" },
    { id: "white", label: "White", value: "#FFFFFF", fg: "#0A0A0A" },
  ],
  content: {
    primaryUrl: "instagram.com/letmescale",
    orgName: "LetMeScale",
    cardCaption: "Access is by appointment.",
    filePrefix: "letmescale",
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
