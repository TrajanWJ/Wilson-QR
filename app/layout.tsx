import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { resolveClientConfig } from "@/lib/client";
import { allFontVarsClassName } from "@/lib/client/fonts";
import { brandVarCss } from "@/lib/client/css";
import { ClientConfigProvider } from "@/lib/client/context";

export function generateMetadata(): Metadata {
  const cfg = resolveClientConfig();
  return {
    title: `${cfg.brandName} · ${cfg.studioTitle}`,
    description: cfg.metaDescription,
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cfg = resolveClientConfig();

  return (
    <html lang="en" className={allFontVarsClassName()}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: brandVarCss(cfg) }} />
      </head>
      <body>
        <Suspense fallback={null}>
          <ClientConfigProvider config={cfg}>{children}</ClientConfigProvider>
        </Suspense>
      </body>
    </html>
  );
}
