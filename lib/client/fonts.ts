// next/font/google requires static, top-level calls, so every font any client
// might use is registered here and selected by family name. Adding a client font
// = add one entry to the matching map.
import { Playfair_Display, Work_Sans } from "next/font/google";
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

const HEADING: Record<string, { variable: string }> = {
  "Playfair Display": playfair,
};
const BODY: Record<string, { variable: string }> = {
  "Work Sans": workSans,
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
