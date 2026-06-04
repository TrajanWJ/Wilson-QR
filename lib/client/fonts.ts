// next/font/google requires static, top-level calls, so every font any client
// might use is registered here and selected by family name. Adding a client font
// = add one entry to the matching map.
import { Outfit, Playfair_Display, Work_Sans } from "next/font/google";
import localFont from "next/font/local";
import type { ClientConfig } from "./types";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});
const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-work-sans",
  display: "swap",
});
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});
// LetMeScale display face — self-hosted variable font (not on Google Fonts).
const generalSans = localFont({
  src: "../../app/fonts/GeneralSans-Variable.woff2",
  variable: "--font-general-sans",
  display: "swap",
});

const HEADING: Record<string, { variable: string }> = {
  "Playfair Display": playfair,
  "General Sans": generalSans,
};
const BODY: Record<string, { variable: string }> = {
  "Work Sans": workSans,
  Outfit: outfit,
};

/**
 * Returns the className that registers the client's fonts (apply to <html>),
 * plus the CSS variable names so the layout can map --font-heading/--font-body.
 */
export function fontsFor(cfg: ClientConfig) {
  const h = HEADING[cfg.fonts.serif.family] ?? playfair;
  const b = BODY[cfg.fonts.sans.family] ?? workSans;
  return {
    className: `${h.variable} ${b.variable}`,
    headingVar: cfg.fonts.serif.cssVar,
    bodyVar: cfg.fonts.sans.cssVar,
  };
}

/**
 * Every registered font's variable class, applied to <html> so that switching
 * the active brand at runtime (?c=) can point --font-heading/--font-body at any
 * client's font without that font being unloaded.
 */
export function allFontVarsClassName(): string {
  const all = [
    ...Object.values(HEADING),
    ...Object.values(BODY),
  ];
  return Array.from(new Set(all.map((f) => f.variable))).join(" ");
}
