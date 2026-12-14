import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Footer, Header } from "@/components/ui";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: BRAND.title,
  description: BRAND.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ivory font-sans text-charcoal antialiased">
        <StoreProvider>
          <Header />
          <main className="mx-auto w-full max-w-[1600px] px-3 sm:px-6 lg:px-10">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
