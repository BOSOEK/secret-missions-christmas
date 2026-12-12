import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { THEME } from "@/config/theme";
import { DEFAULT_LANG, getDict } from "@/i18n";
import { LangProvider } from "@/i18n/LangProvider";
import { HolidayBackdrop, LightString, SnowDrift } from "@/components/HolidayDecor";
import "./globals.css";

const t = getDict(DEFAULT_LANG);

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600", "700"] });

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: t.meta.title,
  description: t.meta.description,
  openGraph: {
    title: t.landing.heroTitle,
    description: t.meta.description,
    images: [{ url: "/api/og", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/api/og"] },
};

export const viewport: Viewport = {
  themeColor: THEME.colors.cream,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={DEFAULT_LANG} className={`${fredoka.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <HolidayBackdrop />
        <LightString />
        <LangProvider>{children}</LangProvider>
        <SnowDrift />
        <Analytics />
      </body>
    </html>
  );
}
