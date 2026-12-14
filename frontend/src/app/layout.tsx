import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DEEP — Fragrances",
  description: "DEEP fragrances for Egypt. Cash on Delivery.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ivory text-charcoal font-sans antialiased">{children}</body>
    </html>
  );
}
