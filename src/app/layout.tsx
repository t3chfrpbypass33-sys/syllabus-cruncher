import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Plus_Jakarta_Sans } from "next/font/google";
import { GoogleAnalytics } from "@/components/google-analytics";
import { CookieConsentBanner } from "@/components/cookie-consent";
import "./globals.css";
import "katex/dist/katex.min.css";

const heading = Space_Grotesk({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-heading-src",
});
const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-sans-src",
});

export const metadata: Metadata = {
  title: "Syllabus Cruncher — Ton syllabus devient un plan de révision",
  description:
    "Colle ton syllabus, obtiens en 30 secondes un calendrier de micro-tâches de 15 à 30 minutes. Paiement Airtel Money, Moov Money ou carte.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${heading.variable} ${sans.variable}`}>
      <body className="antialiased"><GoogleAnalytics />{children}<CookieConsentBanner /></body>
    </html>
  );
}
