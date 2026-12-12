import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { RotatingCards } from "@/components/RotatingCards";
import { DEFAULT_LANG, getDict } from "@/i18n";

export default function Home() {
  const t = getDict(DEFAULT_LANG);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 px-5 pb-10 pt-8">
      <section className="flex flex-col gap-5 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-holly">{t.landing.eyebrow}</p>
        <h1 className="font-display text-[36px] font-bold leading-[1.05]">{t.landing.heroTitle}</h1>
        <p className="text-lg text-pine/75">{t.landing.heroSub}</p>
      </section>

      <section className="flex flex-col gap-3">
        <Link href="/create" className={buttonClass("primary")}>
          {t.common.createTable}
        </Link>
        <Link href="/mission" className={buttonClass("secondary")}>
          {t.landing.soloCta}
        </Link>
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
      </section>

      <footer className="text-center text-sm text-pine/60">{t.landing.footer}</footer>
    </main>
  );
}
