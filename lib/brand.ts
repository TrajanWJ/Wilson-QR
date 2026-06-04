// Wilson Premier Properties brand tokens.
// Source of truth mirrors brand/brand-tokens.json from the main website.

export const BRAND = {
  linen: "#ECE9E7",
  taupe: "#BCA28A",
  rust: "#9D5F36",
  charcoal: "#2B2B2B",
  ruby: "#AD1D23",
  navy: "#202B54",
  forest: "#337D58",
  white: "#FFFFFF",
} as const;

export type BrandColor = keyof typeof BRAND;

// Center-logo assets shipped in /public/brand.
export const LOGOS = {
  iconCharcoal: "/brand/logo-icon-charcoal.png",
  iconLinen: "/brand/logo-icon-linen.png",
  iconColor: "/brand/logo-icon-color.png",
  lockupCharcoal: "/brand/wordmark-charcoal.png",
  lockupLinen: "/brand/wordmark-linen.png",
  lockupGold: "/brand/wordmark-gold.png",
} as const;

export type LogoKey = keyof typeof LOGOS;
