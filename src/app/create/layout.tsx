import { getDict } from "@/i18n";
import { pageMetadata } from "@/lib/seo";

const t = getDict("en");

export const metadata = pageMetadata({
  lang: "en",
  title: t.meta.createTitle,
  description: t.meta.createDescription,
  shareTitle: t.meta.shareTitle,
  shareDescription: t.meta.shareDescription,
  path: "/create",
});

export default function CreateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
