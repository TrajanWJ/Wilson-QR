import QrGenerator from "@/components/qr-generator";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function Home() {
  // Brand chrome (header logo/title, colors, footer) is resolved from the
  // ClientConfigProvider so that built-in *and* custom (localStorage) profiles
  // theme the whole page. `?c=` selection is handled inside the provider.
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <QrGenerator />
      <SiteFooter />
    </main>
  );
}
