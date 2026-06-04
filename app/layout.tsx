import type { Metadata } from "next";
import "./globals.css";
import { resolveClientConfig } from "@/lib/client";
import { fontsFor } from "@/lib/client/fonts";
import { ClientConfigProvider } from "@/lib/client/context";

export function generateMetadata(): Metadata {
  const cfg = resolveClientConfig();
  return {
    title: `${cfg.brandName} · ${cfg.studioTitle}`,
    description: cfg.metaDescription,
  };
}

function brandVars(cfg: ReturnType<typeof resolveClientConfig>, headingVar: string, bodyVar: string) {
  const p = cfg.palette;
  const n = cfg.neutrals;
  return `:root{
    --brand-surface:${p.surface};
    --brand-ink:${p.ink};
    --brand-accent:${p.accent};
    --brand-accent-hover:${p.accentHover ?? p.accent};
    --brand-secondary:${p.secondary};
    --brand-strong:${n.strong};
    --brand-on-strong:${n.onStrong};
    --brand-strong-hover:${n.strongHover};
    --brand-card:${n.card};
    --brand-subtle:${n.subtle};
    --brand-chip:${n.chip};
    --brand-line:${n.line};
    --brand-line-soft:${n.lineSoft};
    --brand-muted:${n.muted};
    --brand-muted-soft:${n.mutedSoft};
    --brand-muted-strong:${n.mutedStrong};
    --font-heading:var(${headingVar});
    --font-body:var(${bodyVar});
  }`.replace(/\s+/g, " ");
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cfg = resolveClientConfig();
  const fonts = fontsFor(cfg);

  return (
    <html lang="en" className={fonts.className}>
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: brandVars(cfg, fonts.headingVar, fonts.bodyVar),
          }}
        />
      </head>
      <body>
        <ClientConfigProvider config={cfg}>{children}</ClientConfigProvider>
      </body>
    </html>
  );
}
