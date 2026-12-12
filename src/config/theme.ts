// Swap this file (and src/data/missions.ts) to reskin for another holiday.
// Tailwind color tokens live in src/app/globals.css and should match `colors` below.
export const THEME = {
  holiday: "Christmas",
  appName: "Secret Missions",
  emoji: "🎄",
  accentEmoji: "❄️",
  revealEmoji: "🎁",
  heroTitle: "Secret missions for your Christmas table 🎄",
  heroSub:
    "Everyone gets a secret mission on their phone. Pull it off without getting caught. Unwrap them all at dessert.",
  tablePlaceholder: "The Johnson Table",
  loading: "🎄 Setting the table…",
  stepRevealTitle: "Unwrap at dessert",
  stepRevealText: "The host unwraps all missions. See who pulled it off — and who got caught.",
  shortPitch: "Everyone gets a secret mission. Unwrap them all at dessert.",
  revealButton: "Unwrap the missions 🎁",
  revealHint: "The host will unwrap everyone's missions at dessert 🎁",
  revealConfirm: "Everyone's missions will be unwrapped. Ready for dessert?",
  resultsHeader: "🎁 The big unwrap!",
  playAgain: "Play again on New Year's Eve 🎆",
  footer: "Free. No sign-up. Made with love from Korea 🇰🇷",
  colors: {
    cream: "#FFFAF3",
    holly: "#15803D",
    pine: "#1F3A2B",
    cranberry: "#C62828",
  },
} as const;
