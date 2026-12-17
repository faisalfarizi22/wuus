import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const satoshi = localFont({
  src: [
    {
      path: "../public/fonts/Satoshi-Variable.woff2",
      style: "normal",
    },
    {
      path: "../public/fonts/Satoshi-VariableItalic.woff2",
      style: "italic",
    },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

const outfit = localFont({
  src: "../public/fonts/Outfit-Variable.woff2",
  variable: "--font-outfit",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://webuntukusaha.com"),
  title: "WUUS — Jasa Buat & Kelola Website UMKM dan Sistem Usaha",
  description:
    "Jasa pembuatan dan pengelolaan website untuk usaha Anda. Biaya pembuatan mulai Rp1.199.000, termasuk pemeliharaan selama bulan pertama.",
  alternates: {
    canonical: "https://webuntukusaha.com",
  },
  openGraph: {
    title: "WUUS — Buat & Kelola Website UMKM Indonesia",
    description:
      "Anda fokus jalankan usaha—kami yang membangun website, merawat server, menjaga keamanan dasar, memperbaiki bug, dan membantu pembaruan ringan.",
    url: "https://webuntukusaha.com",
    siteName: "WUUS — Web Untuk Usaha",
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "WUUS — Buat & Kelola Website Usaha & UMKM",
    description:
      "Pembuatan website mulai Rp1.199.000. Lihat cakupan dan biaya pemeliharaan setiap paket.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${satoshi.variable} ${outfit.variable} font-sans antialiased scroll-smooth selection:bg-amber-500/20 selection:text-[#1C2733]`}
    >
      <body className="min-h-full flex flex-col font-sans bg-white text-[#1C2733] antialiased">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
