import { getDict } from "@/i18n";
import { pageMetadata } from "@/lib/seo";

const t = getDict("en");

export const metadata = pageMetadata({
  lang: "en",
  title: t.meta.soloTitle,
  description: t.meta.soloDescription,
  path: "/mission",
});

export default function MissionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
