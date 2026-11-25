import type { CreedQuote } from "@/types/playbook";

/** Quotes every user starts with. They can't be changed or deleted; the user adds their own. */
export const STARTER_QUOTES: readonly CreedQuote[] = [
  {
    id: "starter-1",
    text: "Protect the account first. Profit is what is left when you stay in the game.",
    tag: "Rule #1: Capital",
  },
  {
    id: "starter-2",
    text: "I do not need to trade every move. I need to wait for my edge.",
    tag: "Patience",
  },
  {
    id: "starter-3",
    text: "My stop is part of the plan, not a suggestion. I never move it.",
    tag: "Risk",
  },
  {
    id: "starter-4",
    text: "One bad trade is data. A revenge trade is a decision. I choose the process.",
    tag: "Mindset",
  },
  {
    id: "starter-5",
    text: "Discipline is doing the boring thing again, exactly as written.",
    tag: "Discipline",
  },
  {
    id: "starter-6",
    text: "Size for the loss, not for the dream. The plan survives only if I do.",
    tag: "Position size",
  },
  {
    id: "starter-7",
    text: "If I am not calm, I am not trading. The market will be here tomorrow.",
    tag: "Mindset",
  },
  {
    id: "starter-8",
    text: "Review the process, not the result. Good trades can lose; bad trades can win.",
    tag: "Review",
  },
];

export const isOwnQuote = (quote: CreedQuote) => !quote.id.startsWith("starter-");

/** The user's own quotes first, then the starters. */
export const allQuotes = (own: readonly CreedQuote[]): CreedQuote[] => [...own, ...STARTER_QUOTES];

const DAY_MS = 86_400_000;

/** The quote of a day ("YYYY-MM-DD"): the same one all day, another one tomorrow. */
export function quoteOfTheDay(quotes: readonly CreedQuote[], day: string): CreedQuote {
  const days = Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
  const index = (((Number.isNaN(days) ? 0 : days) % quotes.length) + quotes.length) % quotes.length;
  return quotes[index] ?? STARTER_QUOTES[0]!;
}

/** A different quote than `currentId` (`random` is injectable for tests). */
export function anotherQuote(
  quotes: readonly CreedQuote[],
  currentId: string,
  random: () => number = Math.random,
): CreedQuote {
  const others = quotes.filter((q) => q.id !== currentId);
  const pool = others.length > 0 ? others : quotes;
  return pool[Math.floor(random() * pool.length)] ?? STARTER_QUOTES[0]!;
}

/** Words of a quote that are shown in the accent colour. */
const EMPHASIS = [
  "risk",
  "discipline",
  "patience",
  "process",
  "plan",
  "stop",
  "capital",
  "edge",
  "wait",
  "calm",
  "protect",
  "account",
];
const PATTERN = new RegExp(`\\b(${EMPHASIS.join("|")})\\b`, "gi");

export function emphasise(text: string): { text: string; strong: boolean }[] {
  return text
    .split(PATTERN)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, strong: EMPHASIS.includes(part.toLowerCase()) }));
}
