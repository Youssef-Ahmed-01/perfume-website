import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Fraunces, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { LangProvider, type Lang } from "@/lib/i18n";
import { Footer, Header, SkipLink } from "@/components/ui";
import { BRAND } from "@/lib/brand";

/* Elegant pairing: Fraunces (Latin editorial serif) + IBM Plex Sans Arabic
   (premium Arabic, also covers Latin). Self-hosted by next/font at build. */
const fraunces = Fraunces({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-serif", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "600", "700"], variable: "--font-arabic", display: "swap", preload: false });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: BRAND.title, template: "%s — MONTU" },
  description: BRAND.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: BRAND.title,
    description: BRAND.description,
    siteName: "مونتو Fragrances",
    locale: "en_EG",
    alternateLocale: ["ar_EG"],
    type: "website",
    images: [{ url: "/brand/montu-favicon-512.png", width: 512, height: 512 }],
  },
  twitter: { card: "summary", title: BRAND.title, description: BRAND.description },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/brand/montu-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/montu-favicon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/montu-favicon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/brand/montu-favicon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Saved language cookie gives correct lang/dir on first paint (no RTL flash).
  const headerLang = (await headers()).get("x-anpu-lang");
  const cookieLang = (await cookies()).get("anpu_lang")?.value;
  const initialLang: Lang =
    headerLang === "ar" || headerLang === "en" ? headerLang
    : cookieLang === "ar" ? "ar" : "en";
  return (
    <html lang={initialLang} dir={initialLang === "ar" ? "rtl" : "ltr"} className={`${fraunces.variable} ${plexArabic.variable}`}>
      <head>
        {/* Manual hreflang: Next metadata alternates strip ?lang= query strings. */}
        <link rel="alternate" hrefLang="en-EG" href={`${siteUrl}/?lang=en`} />
        <link rel="alternate" hrefLang="ar-EG" href={`${siteUrl}/?lang=ar`} />
        <link rel="alternate" hrefLang="x-default" href={siteUrl} />
      </head>
      <body className="bg-ivory font-sans text-charcoal antialiased">
        <LangProvider initialLang={initialLang}>
          <SkipLink />
          <StoreProvider>
            <Header />
            <main id="main" className="mx-auto w-full max-w-[1600px] px-3 sm:px-6 lg:px-10">{children}</main>
            <Footer />
          </StoreProvider>
        </LangProvider>
      </body>
    </html>
  );
}
