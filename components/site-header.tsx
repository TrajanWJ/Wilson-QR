"use client";

import { useClientConfig } from "@/lib/client/context";

/**
 * Wilson Premier Properties dedicated header — no brand switcher,
 * no profile editor. This is a single-brand deployment.
 */
export function SiteHeader() {
  const cfg = useClientConfig();
  return (
    <header className="border-b border-line bg-header text-header-fg">
      <div className="mx-auto flex max-w-6xl items-center gap-x-4 px-4 py-4 sm:px-6 sm:py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cfg.logos.iconLight} alt={cfg.brandName} className="h-9 w-auto" />
        <div className="leading-tight">
          <p className="brand-overline text-secondary">{cfg.brandName}</p>
          <h1 className="font-serif text-xl text-header-fg">{cfg.studioTitle}</h1>
        </div>
      </div>
    </header>
  );
}
