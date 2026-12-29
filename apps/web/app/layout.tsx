import type { Metadata, Viewport } from "next";
import { PRODUCT } from "@invariant/config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${PRODUCT.name} — ${PRODUCT.tagline}`,
  description:
    "A voice that retells coding questions in 23 Indian languages, then breaks your own approach with the smallest case that defeats it.",
};

export const viewport: Viewport = {
  themeColor: "#0d1117",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Noto faces for every script in the picker, loaded once. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href={
            "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700" +
            "&family=Noto+Sans+Devanagari:wght@400;600" +
            "&family=Noto+Sans+Bengali:wght@400;600" +
            "&family=Noto+Sans+Tamil:wght@400;600" +
            "&family=Noto+Sans+Telugu:wght@400;600" +
            "&family=Noto+Sans+Kannada:wght@400;600" +
            "&family=Noto+Sans+Malayalam:wght@400;600" +
            "&family=Noto+Sans+Gujarati:wght@400;600" +
            "&family=Noto+Sans+Gurmukhi:wght@400;600" +
            "&family=Noto+Sans+Oriya:wght@400;600" +
            "&family=Noto+Nastaliq+Urdu:wght@400;600" +
            "&family=Noto+Naskh+Arabic:wght@400;600" +
            "&family=Noto+Sans+Ol+Chiki" +
            "&family=Noto+Sans+Meetei+Mayek" +
            "&display=swap"
          }
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
