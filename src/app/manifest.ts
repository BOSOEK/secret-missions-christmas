import type { MetadataRoute } from "next";
import { THEME } from "@/config/theme";
import { getDict } from "@/i18n";

export default function manifest(): MetadataRoute.Manifest {
  const t = getDict("en");
  return {
    name: `${t.common.appName} — Christmas Edition`,
    short_name: t.common.appName,
    description: t.meta.description,
    start_url: "/",
    display: "standalone",
    background_color: THEME.colors.cream,
    theme_color: THEME.colors.holly,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
