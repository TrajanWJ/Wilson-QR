import QrGenerator from "@/components/qr-generator";
import { resolveClientConfig } from "@/lib/client";

export default function Home() {
  const cfg = resolveClientConfig();

  return (
    <main className="min-h-screen">
      <header className="border-b border-line bg-strong text-on-strong">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cfg.logos.iconLight}
            alt={cfg.brandName}
            className="h-9 w-auto"
          />
          <div className="leading-tight">
            <p className="brand-overline text-secondary">{cfg.brandName}</p>
            <h1 className="font-serif text-xl text-on-strong">{cfg.studioTitle}</h1>
          </div>
        </div>
      </header>

      <QrGenerator />

      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        {cfg.footerText}
      </footer>
    </main>
  );
}
