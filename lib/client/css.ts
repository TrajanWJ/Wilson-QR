import type { ClientConfig } from "./types";

// The brand CSS custom properties for a client, as a flat map. Used both by the
// server layout (serialized into a <style> for no-flash) and by the client
// provider (applied to documentElement when ?c= switches the brand at runtime).
export function brandVarMap(cfg: ClientConfig): Record<string, string> {
  const p = cfg.palette;
  const n = cfg.neutrals;
  return {
    "--brand-surface": p.surface,
    "--brand-ink": p.ink,
    "--brand-accent": p.accent,
    "--brand-accent-hover": p.accentHover ?? p.accent,
    "--brand-secondary": p.secondary,
    "--brand-header-bg": n.headerBg,
    "--brand-header-fg": n.headerFg,
    "--brand-strong": n.strong,
    "--brand-on-strong": n.onStrong,
    "--brand-strong-hover": n.strongHover,
    "--brand-card": n.card,
    "--brand-subtle": n.subtle,
    "--brand-chip": n.chip,
    "--brand-line": n.line,
    "--brand-line-soft": n.lineSoft,
    "--brand-muted": n.muted,
    "--brand-muted-soft": n.mutedSoft,
    "--brand-muted-strong": n.mutedStrong,
    "--font-heading": `var(${cfg.fonts.serif.cssVar})`,
    "--font-body": `var(${cfg.fonts.sans.cssVar})`,
  };
}

export function brandVarCss(cfg: ClientConfig): string {
  const entries = Object.entries(brandVarMap(cfg))
    .map(([k, v]) => `${k}:${v};`)
    .join("");
  return `:root{${entries}}`;
}
