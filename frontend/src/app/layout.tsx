import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Footer, Header } from "@/components/ui";
import { BRAND } from "@/lib/brand";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: BRAND.title, template: "%s — JACKAL" },
  description: BRAND.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: BRAND.title,
    description: BRAND.description,
    siteName: "JACKAL Fragrances",
    locale: "en_EG",
    type: "website",
    images: [{ url: "/brand/jackal-favicon-512.png", width: 512, height: 512 }],
  },
  twitter: { card: "summary", title: BRAND.title, description: BRAND.description },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/brand/jackal-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/jackal-favicon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/jackal-favicon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/brand/jackal-favicon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ivory font-sans text-charcoal antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-charcoal focus:px-5 focus:py-3 focus:font-bold focus:text-ivory">Skip to perfumes</a>
        <StoreProvider>
          <Header />
          <main id="main" className="mx-auto w-full max-w-[1600px] px-3 sm:px-6 lg:px-10">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
