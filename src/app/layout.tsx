import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { THEME } from "@/config/theme";
import { DEFAULT_LANG, getDict } from "@/i18n";
import { SITE_URL } from "@/lib/site";
import { LangProvider } from "@/i18n/LangProvider";
import { HolidayBackdrop, LightString, SnowDrift } from "@/components/HolidayDecor";
import "./globals.css";

const t = getDict(DEFAULT_LANG);

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600", "700"] });

// Defaults for every page; each route sets its own title, canonical URL and previews (src/lib/seo.ts).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: t.common.appName,
  title: t.meta.title,
  description: t.meta.description,
  appleWebApp: { title: t.common.appName, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    siteName: t.meta.siteName,
    title: t.meta.shareTitle,
    description: t.meta.shareDescription,
    locale: t.meta.ogLocale,
    images: [{ url: "/api/og", width: 1200, height: 630, alt: t.meta.imageAlt, type: "image/png" }],
  },
  twitter: { card: "summary_large_image", title: t.meta.shareTitle, description: t.meta.shareDescription, images: ["/api/og"] },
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
