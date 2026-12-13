import type { Metadata } from "next";
import { getDict, LANGS, type Lang } from "@/i18n";
import { SITE_URL } from "@/lib/site";

const OG_SIZE = { width: 1200, height: 630 };

type PageMeta = {
  lang: Lang;
  /** Search result title / browser tab. */
  title: string;
  /** Search result snippet. */
  description: string;
  /** Link preview title and text; default to title / description. */
  shareTitle?: string;
  shareDescription?: string;
  /** Canonical path, e.g. "/" or "/create". */
  path: string;
  /** OG image path; defaults to the generic card in this language. */
  image?: string;
  /** Map of language → path when the page exists in several languages. */
  languages?: Partial<Record<Lang, string>>;
  /** Private pages (rooms): previews work, search engines skip them. */
  noindex?: boolean;
};

/** Search + link-preview metadata for one page, shared by every route. */
export function pageMetadata(m: PageMeta): Metadata {
  const t = getDict(m.lang);
  const shareTitle = m.shareTitle ?? m.title;
  const shareDescription = m.shareDescription ?? m.description;
  const image = { url: m.image ?? `/api/og?lang=${m.lang}`, ...OG_SIZE, alt: t.meta.imageAlt, type: "image/png" };
  const languages = m.languages ? { ...m.languages, "x-default": m.languages.en ?? m.path } : undefined;
  return {
    title: m.title,
    description: m.description,
    keywords: m.noindex ? undefined : t.meta.keywords,
    alternates: m.noindex ? undefined : { canonical: m.path, languages },
    robots: m.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: "website",
      url: m.path,
      siteName: t.meta.siteName,
      title: shareTitle,
      description: shareDescription,
      locale: t.meta.ogLocale,
      alternateLocale: LANGS.filter((l) => l !== m.lang).map((l) => getDict(l).meta.ogLocale),
      images: [image],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description: shareDescription, images: [image] },
  };
}

/** schema.org description of the app, embedded on the landing pages for rich search results. */
export function landingJsonLd(lang: Lang) {
  const t = getDict(lang);
  const url = lang === "en" ? SITE_URL : `${SITE_URL}/${lang}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t.meta.siteName,
    alternateName: t.common.appName,
    url,
    description: t.meta.description,
    inLanguage: lang,
    applicationCategory: "GameApplication",
    operatingSystem: "Any (web browser)",
    image: `${SITE_URL}/api/og?lang=${lang}`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    isAccessibleForFree: true,
  };
}
