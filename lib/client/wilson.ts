import type { ClientConfig } from "./types";

// Wilson Premier Properties — luxury lakefront vacation rentals, Smith Mountain
// Lake VA. Values extracted verbatim from the original hardcoded studio.
export const wilson: ClientConfig = {
  id: "wilson",
  domains: ["qr.wilson-premier.com", "trajan-qr.vercel.app", "localhost"],
  brandName: "Wilson Premier Properties",
  studioTitle: "QR Studio",
  metaDescription:
    "Generate on-brand QR codes for Wilson Premier Properties — links, WiFi, contact cards, and more.",
  footerText: "Every code is generated on-brand · Wilson Premier Properties",

  palette: {
    surface: "#ECE9E7",
    ink: "#2B2B2B",
    accent: "#9D5F36",
    accentHover: "#874F2C",
    secondary: "#BCA28A",
    extras: [
      { id: "gold", label: "Gold", value: "#B08D57" },
      { id: "ruby", label: "Ruby", value: "#AD1D23" },
      { id: "navy", label: "Navy", value: "#202B54" },
      { id: "forest", label: "Forest", value: "#337D58" },
    ],
  },
  neutrals: {
    headerBg: "#2B2B2B",
    headerFg: "#ECE9E7",
    strong: "#2B2B2B",
    onStrong: "#ECE9E7",
    strongHover: "#000000",
    card: "#FFFFFF",
    subtle: "#FAF9F8",
    chip: "#F3F0ED",
    line: "#D8D2CC",
    lineSoft: "#E3DED8",
    muted: "#8A847E",
    mutedSoft: "#A39D97",
    mutedStrong: "#6B6661",
  },
  fonts: {
    serif: { family: "Playfair Display", cssVar: "--font-playfair" },
    sans: { family: "Work Sans", cssVar: "--font-work-sans" },
  },
  logos: {
    iconMask: "/clients/wilson/logo-icon-charcoal.png",
    iconColor: "/clients/wilson/logo-icon-color.png",
    iconLight: "/clients/wilson/logo-icon-linen.png",
    wordmarkOnLight: "/clients/wilson/wordmark-charcoal.png",
    wordmarkOnDark: "/clients/wilson/wordmark-linen.png",
    wordmarkCropTop: 0.72,
  },

  enabledModes: ["url", "wifi", "vcard", "raw"],
  qrDefaults: {
    dotColor: "#9D5F36",
    eyeColor: "#2B2B2B",
    bgColor: "#FFFFFF",
    dotStyle: "rounded",
    cornerStyle: "extra-rounded",
    logoEnabled: true,
    logoTint: "ink",
    logoSize: 0.26,
  },
  cardBackgrounds: [
    { id: "linen", label: "Linen", value: "#ECE9E7", fg: "#2B2B2B" },
    { id: "white", label: "White", value: "#FFFFFF", fg: "#2B2B2B" },
    { id: "charcoal", label: "Charcoal", value: "#2B2B2B", fg: "#ECE9E7" },
  ],
  content: {
    primaryUrl: "wilson-premier.com",
    orgName: "Wilson Premier Properties",
    cardCaption: "Scan to explore",
    filePrefix: "wilson-premier",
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
