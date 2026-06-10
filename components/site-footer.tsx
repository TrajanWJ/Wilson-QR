"use client";

import { useClientConfig } from "@/lib/client/context";

export function SiteFooter() {
  const cfg = useClientConfig();
  return (
    <footer className="border-t border-line py-6 text-center text-xs text-muted">
      {cfg.footerText}
    </footer>
  );
}
