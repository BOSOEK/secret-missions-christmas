import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
      alternates: { languages: { en: SITE_URL, es: `${SITE_URL}/es` } },
    },
    {
      url: `${SITE_URL}/es`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: { languages: { en: SITE_URL, es: `${SITE_URL}/es` } },
    },
    { url: `${SITE_URL}/create`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/mission`, lastModified, changeFrequency: "monthly", priority: 0.6 },
  ];
}
