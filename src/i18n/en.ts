import { THEME } from "@/config/theme";

const { emoji, accentEmoji, revealEmoji } = THEME;

/**
 * English UI copy. Every other language file must have the same shape (see `Dict`).
 * Holiday-specific wording lives here too; emoji and colors come from THEME.
 */
export const en = {
  meta: {
    title: `Secret Missions — Christmas Edition ${emoji}`,
    description:
      "Everyone gets a secret mission on their phone. Pull it off without getting caught. Unwrap them all at dessert.",
    joinTitle: (table: string) => `Join ${table} — Secret Missions ${emoji}`,
    joinDescription: "You've been invited to a secret mission at the table. Tap to get yours.",
    resultsDescription: "See who pulled off their secret mission — and who got caught. Play free at your table.",
  },
  common: {
    appName: "Secret Missions",
    back: "← Back",
    you: " (you)",
    createTable: `Create a table ${emoji}`,
    shortPitch: "Everyone gets a secret mission. Unwrap them all at dessert.",
    resultsHeadline: (table: string, done: number, total: number) =>
      `${table} pulled off ${done}/${total} secret missions ${emoji}`,
    joinInvite: (table: string) => `Join ${table} for secret missions ${emoji}`,
  },
  levels: {
    1: "🟢 Easy",
    2: "🟡 Sneaky",
    3: "🔴 Legendary",
  } as Record<1 | 2 | 3, string>,
  landing: {
    eyebrow: `${accentEmoji} Secret Missions`,
    heroTitle: `Secret missions for your Christmas table ${emoji}`,
    heroSub:
      "Everyone gets a secret mission on their phone. Pull it off without getting caught. Unwrap them all at dessert.",
    soloCta: "Just give me a mission",
    groupSize: "Works great with 3–30 people around one table.",
    examplesTitle: "Missions look like this 👇",
    howTitle: "How it works",
    steps: [
      { emoji: "🍽️", title: "Set the table", text: "Create a table and share the link or QR code. No apps, no sign-up." },
      { emoji: "🤫", title: "Get a secret mission", text: "Everyone gets their own mission on their phone. Don't let anyone see it." },
      { emoji: revealEmoji, title: "Unwrap at dessert", text: "The host unwraps all missions. See who pulled it off — and who got caught." },
    ],
    footer: "Free. No sign-up. Made with love from Korea 🇰🇷",
  },
  create: {
    title: `Set the table ${emoji}`,
    sub: "You'll get a link to share with everyone at dinner.",
    tableLabel: "Table name",
    tablePlaceholder: "The Johnson Table",
    nameLabel: "Your name",
    namePlaceholder: "Mom",
    busy: "Setting the table…",
    submit: "Create table 🍽️",
  },
  solo: {
    title: "Your secret mission 🤫",
    sub: "Pull it off at dinner without anyone noticing.",
    another: "🔄 Another one",
    playTitle: "Play with your family 🍽️",
  },
  card: {
    tapToReveal: "Tap to reveal",
    noPeeking: "Make sure nobody's peeking 👀",
    label: "Secret mission",
    hide: "Hide 🙈",
  },
  share: {
    invite: "Invite the table 👇",
    copy: "Copy link",
    copied: "Copied ✓",
    share: "Share…",
    showQr: "QR code",
    hideQr: "Hide QR",
  },
  table: {
    loading: `${emoji} Setting the table…`,
    unreachable: "Couldn't reach the table. Retrying…",
    missingTitle: "This table has been cleared",
    missingText: "The link may be mistyped, or the game ended more than 30 days ago.",
    startNew: `Start a new table ${emoji}`,
    eyebrow: `Secret Missions ${emoji}`,
    peopleCount: (n: number) => `${n} ${n === 1 ? "person" : "people"} at the table`,
    atTable: (n: number) => `At the table (${n})`,
    invited: `You're invited! ${accentEmoji}`,
    joinSub: "Enter your name to get your secret mission. Don't let anyone see it.",
    namePlaceholder: "Your name",
    joining: "Sealing your envelope…",
    join: "Get my mission 🤫",
    greeting: (name: string) => `Hi ${name}! Here's your secret mission:`,
    faceDown: "📱 Keep your phone face down. Act natural.",
    done: "Done ✓",
    caught: "Got caught 😅",
    doneState: "✅ Pulled it off!",
    caughtState: "😅 Got caught!",
    undo: "Undo",
    swap: "🔄 Swap mission (1 left)",
    swapped: "Mission swapped (0 left)",
    revealCaption: "Host only: when dessert is served 👇",
    revealButton: `Unwrap the missions ${revealEmoji}`,
    revealHint: `The host will unwrap everyone's missions at dessert ${revealEmoji}`,
    revealConfirm: "Everyone's missions will be unwrapped. Ready for dessert?",
    revealNow: "Reveal now!",
    revealing: "Revealing…",
    notYet: "Not yet",
  },
  results: {
    alreadyRevealed: (table: string) => `Missions already revealed! Here's how ${table} did 👇`,
    header: `${revealEmoji} The big unwrap!`,
    pulledOff: "missions pulled off",
    mvpLabel: "🏆 Table MVP",
    mvpBadge: "MVP of the table!",
    status: { done: "✅ Pulled it off", caught: "😅 Caught", pending: "🤷 Didn't try" },
    share: "Share results 📣",
    linkCopied: "Link copied! 📋",
    playAgain: "Play again on New Year's Eve 🎆",
  },
  og: {
    edition: `${accentEmoji} Secret Missions · Christmas Edition`,
    resultsSub: "Get your own table's secret missions — free, no sign-up.",
    mvp: (name: string) => `🏆 MVP: ${name}`,
  },
};

export type Dict = typeof en;
