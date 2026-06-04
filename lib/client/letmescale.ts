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
    surface: "#000000", // void black page
    ink: "#FFFFFF", // primary text (white on dark)
    accent: "#991B1B", // surgical red (red-800) — the punctuation
    accentHover: "#7F1D1D", // deep red (red-900)
    secondary: "#8A8A8A", // muted graphite for overlines / neutral swatch
    extras: [{ id: "logored", label: "Logo Red", value: "#B91C1C" }],
  },
  neutrals: {
    strong: "#1A1A1A", // elevated band/button on black
    onStrong: "#FFFFFF",
    strongHover: "#252525",
    card: "#0A0A0A", // panels
    subtle: "#141414", // preview backdrop (faint frame around the black code)
    chip: "#1A1A1A",
    line: "#2A2A2A",
    lineSoft: "#1F1F1F",
    muted: "#7A7A7A",
    mutedSoft: "#4A4A4A",
    mutedStrong: "#9A9A9A",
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
    eyeColor: "#991B1B", // surgical red ONLY on the three finder eyes
    bgColor: "#000000",
    dotStyle: "square", // terminal-precise, not playful
    cornerStyle: "square",
    logoEnabled: true,
    logoTint: "original", // real "lms." mark — white + red, as supplied
    logoSize: 0.3, // mark is wide/short, so a larger width reads well
  },
  cardBackgrounds: [
    { id: "void", label: "Void", value: "#000000", fg: "#FFFFFF" },
    { id: "graphite", label: "Graphite", value: "#0A0A0A", fg: "#FFFFFF" },
    { id: "white", label: "White", value: "#FFFFFF", fg: "#0A0A0A" },
  ],
  content: {
    primaryUrl: "letmescale.com",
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
