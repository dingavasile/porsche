import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LIVE_SITE } from "@/lib/env";
import { SITE } from "@/lib/site";
import "./globals.css";

const font = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font", display: "swap" });
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} Demo: mașini premium de vânzare`, template: `%s | ${SITE.name} Demo` },
  description: SITE.description,
  // Prototip cu anunțuri demo: se scoate la lansare.
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={font.variable}>
      <body>
        <a href="#continut" className="skip">Sari la conținut</a>
        <aside className="demo" aria-label="Notă despre prototip">{LIVE_SITE ? <><strong>Site în testare.</strong> Anunțurile marcate „Exemplu” sunt fictive.</> : <><strong>Prototip, date demonstrative.</strong> Mașinile, prețurile și vânzătorii sunt fictivi.</>}</aside>
        <div className="shell">
          <Header />
          <main id="continut">{children}</main>
        </div>
        <Footer />
      </body>
    </html>
  );
}
