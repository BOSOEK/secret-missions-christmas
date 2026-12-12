// Holiday look: emoji and colors. UI copy lives in src/i18n/<lang>.ts.
// To reskin for another holiday, change this file, the color tokens in src/app/globals.css,
// the copy in src/i18n/*.ts and the decks in src/data/.
export const THEME = {
  holiday: "Christmas",
  emoji: "🎄",
  accentEmoji: "❄️",
  revealEmoji: "🎁",
  colors: {
    cream: "#FFFAF3",
    holly: "#15803D",
    pine: "#1F3A2B",
    cranberry: "#C62828",
  },
} as const;
