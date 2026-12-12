"use client";

import Link from "next/link";
import { track } from "@vercel/analytics";
import type { ComponentProps } from "react";
import { LANGS, type Lang } from "@/i18n";
import { useLang } from "@/i18n/LangProvider";

const LABEL: Record<Lang, string> = { en: "EN", es: "ES" };
const LANDING: Record<Lang, string> = { en: "/", es: "/es" };

const pill = (active: boolean) =>
  `min-h-[36px] min-w-[44px] rounded-full px-3 text-sm font-bold transition ${
    active ? "bg-pine text-white" : "text-pine/60 hover:text-pine"
  }`;

/**
 * EN/ES switch. On landing pages (`asLinks`) it links between `/` and `/es`;
 * elsewhere it switches this device's language in place.
 */
export function LangToggle({ asLinks = false }: { asLinks?: boolean }) {
  const { lang, t, setLang } = useLang();
  return (
    <div role="group" aria-label={t.common.langLabel} className="flex gap-1 rounded-full bg-white/80 p-1 ring-1 ring-pine/10">
      {LANGS.map((l) =>
        asLinks ? (
          <Link key={l} href={LANDING[l]} hrefLang={l} aria-current={l === lang} className={`${pill(l === lang)} flex items-center justify-center`}>
            {LABEL[l]}
          </Link>
        ) : (
          <button
            key={l}
            type="button"
            aria-pressed={l === lang}
            onClick={() => {
              if (l === lang) return;
              setLang(l);
              track("lang_switched", { to: l });
            }}
            className={pill(l === lang)}
          >
            {LABEL[l]}
          </button>
        ),
      )}
    </div>
  );
}

/** Link that also makes `lang` this device's language: landing-page CTAs carry their language along. */
export function LangLink({ lang, event, ...props }: ComponentProps<typeof Link> & { lang: Lang; event?: string }) {
  const { setLang } = useLang();
  return (
    <Link
      {...props}
      onClick={() => {
        setLang(lang);
        if (event) track(event);
      }}
    />
  );
}
