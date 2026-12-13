import type { Metadata } from "next";
import { buttonClass } from "@/components/Button";
import { RotatingCards } from "@/components/RotatingCards";
import { LangLink, LangToggle } from "@/components/LangToggle";
import { getDict, type Lang } from "@/i18n";
import { landingJsonLd, pageMetadata } from "@/lib/seo";

/** Landing page, server-rendered in the language of its route (`/` = en, `/es` = es). */
export function Landing({ lang }: { lang: Lang }) {
  const t = getDict(lang);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 px-5 pb-10 pt-5">
      <script
        type="application/ld+json"
        // Static, server-built JSON; escape "<" so it can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(landingJsonLd(lang)).replace(/</g, "\\u003c") }}
      />
      <div className="flex justify-end">
        <LangToggle asLinks />
      </div>

      <section className="flex flex-col gap-5 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-holly">{t.landing.eyebrow}</p>
        <h1 className="font-display text-[36px] font-bold leading-[1.05]">{t.landing.heroTitle}</h1>
        <p className="text-lg text-pine/75">{t.landing.heroSub}</p>
      </section>

      <section className="flex flex-col gap-3">
        <LangLink href="/create" lang={lang} className={buttonClass("primary")}>
          {t.common.createTable}
        </LangLink>
        <LangLink href="/mission" lang={lang} className={buttonClass("secondary")}>
          {t.landing.soloCta}
        </LangLink>
        <p className="text-center text-sm text-pine/60">{t.landing.groupSize}</p>
      </section>

      <section>
        <h2 className="font-display mb-4 text-center text-2xl font-bold">{t.landing.examplesTitle}</h2>
        <RotatingCards />
      </section>

      <section>
        <h2 className="font-display mb-4 text-center text-2xl font-bold">{t.landing.howTitle}</h2>
        <ol className="flex flex-col gap-3">
          {t.landing.steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl bg-white/80 p-4 ring-1 ring-pine/10">
              <span className="text-3xl">{s.emoji}</span>
              <div>
                <p className="font-display text-lg font-semibold">
                  {i + 1}. {s.title}
                </p>
                <p className="text-pine/70">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-center text-sm text-pine/60">{t.landing.customTeaser}</p>
      </section>

      <footer className="text-center text-sm text-pine/60">{t.landing.footer}</footer>
    </main>
  );
}

/** Per-language metadata for the landing routes, with hreflang alternates. */
export function landingMetadata(lang: Lang): Metadata {
  const t = getDict(lang);
  return pageMetadata({
    lang,
    title: t.meta.title,
    description: t.meta.description,
    shareTitle: t.meta.shareTitle,
    shareDescription: t.meta.shareDescription,
    path: lang === "en" ? "/" : `/${lang}`,
    languages: { en: "/", es: "/es" },
  });
}
