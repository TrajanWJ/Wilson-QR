import QrGenerator from "@/components/qr-generator";

export default function Home() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-[#d8d2cc] bg-charcoal text-linen">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-icon-linen.png"
            alt="Wilson Premier Properties"
            className="h-9 w-auto"
          />
          <div className="leading-tight">
            <p className="brand-overline text-taupe">Wilson Premier Properties</p>
            <h1 className="font-serif text-xl text-linen">QR Studio</h1>
          </div>
        </div>
      </header>

      <QrGenerator />

      <footer className="border-t border-[#d8d2cc] py-6 text-center text-xs text-[#8a847e]">
        Every code is generated on-brand · Wilson Premier Properties
      </footer>
    </main>
  );
}
