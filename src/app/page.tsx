import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { RotatingCards } from "@/components/RotatingCards";
import { THEME } from "@/config/theme";

const STEPS = [
  { emoji: "🍽️", title: "Set the table", text: "Create a table and share the link or QR code. No apps, no sign-up." },
  { emoji: "🤫", title: "Get a secret mission", text: "Everyone gets their own mission on their phone. Don't let anyone see it." },
  { emoji: "🥧", title: "Reveal at dessert", text: "The host reveals all missions. See who pulled it off — and who got caught." },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 px-5 pb-10 pt-8">
      <section className="flex flex-col gap-5 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-pumpkin">🍂 {THEME.appName}</p>
        <h1 className="font-display text-[36px] font-bold leading-[1.05]">{THEME.heroTitle}</h1>
        <p className="text-lg text-bark/75">{THEME.heroSub}</p>
      </section>

      <section className="flex flex-col gap-3">
        <Link href="/create" className={buttonClass("primary")}>
          Create a table {THEME.emoji}
        </Link>
        <Link href="/mission" className={buttonClass("secondary")}>
          Just give me a mission
        </Link>
        <p className="text-center text-sm text-bark/60">Works great with 3–30 people around one table.</p>
      </section>

      <section>
        <h2 className="font-display mb-4 text-center text-2xl font-bold">Missions look like this 👇</h2>
        <RotatingCards />
      </section>

      <section>
        <h2 className="font-display mb-4 text-center text-2xl font-bold">How it works</h2>
        <ol className="flex flex-col gap-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl bg-white/80 p-4 ring-1 ring-bark/10">
              <span className="text-3xl">{s.emoji}</span>
              <div>
                <p className="font-display text-lg font-semibold">
                  {i + 1}. {s.title}
                </p>
                <p className="text-bark/70">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="text-center text-sm text-bark/60">{THEME.footer}</footer>
    </main>
  );
}
