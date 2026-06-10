import QrGenerator from "@/components/qr-generator";
import { ClientSwitcher } from "@/components/client-switcher";
import { getClientConfig, resolveClientConfig } from "@/lib/client";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  // ?c= can switch the brand chrome to match a shared link; otherwise the
  // per-deploy default (NEXT_PUBLIC_CLIENT_ID / host) applies.
  const { c } = await searchParams;
  const cfg = getClientConfig(c) ?? resolveClientConfig();

  return (
    <main className="min-h-screen">
      <header className="border-b border-line bg-header text-header-fg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6 sm:py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cfg.logos.iconLight}
            alt={cfg.brandName}
            className="h-9 w-auto"
          />
          <div className="leading-tight">
            <p className="brand-overline text-secondary">{cfg.brandName}</p>
            <h1 className="font-serif text-xl text-header-fg">{cfg.studioTitle}</h1>
          </div>
          <div className="ml-auto">
            <ClientSwitcher />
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
