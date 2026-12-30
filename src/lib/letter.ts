import { file } from "./base.ts";

export type PaperId = "parchment" | "ivory" | "letterpad" | "ash";
export type HandId = "apple" | "aurore" | "reenie" | "typed";
export type RecipientId = "" | "lost" | "loved" | "hurt" | "younger" | "future" | "myself" | "goodbye" | "none";

export type Letter = { recipient: RecipientId; prompt: string; body: string; paper: PaperId; hand: HandId };
export type SavedLetter = Letter & { id: string; keptAt: number };

export const emptyLetter: Letter = { recipient: "", prompt: "", body: "", paper: "parchment", hand: "apple" };

export const PROMPTS = [
  "Something I never got to say.",
  "Someone I still miss.",
  "An apology I owe myself.",
  "A memory I cannot stop revisiting.",
  "A version of myself I had to leave behind.",
  "Something I wish had happened differently.",
  "Something I am finally ready to release.",
  "Something I cannot quite put into words.",
] as const;

export const RECIPIENTS: { id: RecipientId; label: string; salutation: string }[] = [
  { id: "", label: "Whoever needs to hear this", salutation: "Dear, whoever needs to hear this..." },
  { id: "lost", label: "Someone I lost", salutation: "Dear you, whom I lost," },
  { id: "loved", label: "Someone I loved", salutation: "Dear you, whom I loved," },
  { id: "hurt", label: "Someone who hurt me", salutation: "To you, who hurt me," },
  { id: "younger", label: "My younger self", salutation: "Dear younger me," },
  { id: "future", label: "My future self", salutation: "Dear future me," },
  { id: "myself", label: "Myself", salutation: "Dear me," },
  { id: "goodbye", label: "Someone I never got to say goodbye to", salutation: "Dear you, whom I never got to say goodbye to," },
  { id: "none", label: "No one in particular", salutation: "To no one in particular," },
];
export const salutationOf = (id: RecipientId) => RECIPIENTS.find((r) => r.id === id)?.salutation ?? RECIPIENTS[0].salutation;

export const PAPERS: { id: PaperId; label: string; ink: string; soft: string; base: string }[] = [
  { id: "parchment", label: "Old parchment", ink: "#30231d", soft: "#633c2d", base: "#e9d9be" },
  { id: "ivory", label: "Ivory laid", ink: "#2a211d", soft: "#633c2d", base: "#f5ebdd" },
  { id: "letterpad", label: "Ruled letter pad", ink: "#33251e", soft: "#633c2d", base: "#e6cfa9" },
  { id: "ash", label: "Ash paper", ink: "#e9d9be", soft: "#c6a477", base: "#2b221d" },
];
export const paperOf = (id: PaperId) => PAPERS.find((p) => p.id === id) ?? PAPERS[0];
export const paperSrc = (id: PaperId) => file(`/textures/paper-${id}.webp`);

/** Sizes are for a sheet 640px wide with lines 44px apart. */
export const HANDS: { id: HandId; label: string; family: string; size: number; drop: number }[] = [
  { id: "apple", label: "Slow and careful", family: "Homemade Apple", size: 20, drop: 0.02 },
  { id: "aurore", label: "Old letters", family: "La Belle Aurore", size: 29, drop: 0.05 },
  { id: "reenie", label: "In a hurry", family: "Reenie Beanie", size: 34, drop: 0.0 },
  { id: "typed", label: "Typewriter", family: "Special Elite", size: 19, drop: 0.02 },
];
export const handOf = (id: HandId) => HANDS.find((h) => h.id === id) ?? HANDS[0];

export const SHEET = { width: 640, pad: 62, top: 74, line: 44, urduLine: 58, urduSize: 23 } as const;

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
export const isUrdu = (text: string) => RTL.test(text);
/** A paragraph follows its first strong letter, the same rule browsers use for dir="auto". */
export function directionOf(paragraph: string): "rtl" | "ltr" {
  for (const c of paragraph) {
    if (RTL.test(c)) return "rtl";
    if (/\p{L}/u.test(c)) return "ltr";
  }
  return "ltr";
}
/** The whole letter switches to Nastaliq spacing once it is mostly Urdu. */
export function mostlyUrdu(text: string): boolean {
  const letters = [...text].filter((c) => /\p{L}/u.test(c));
  return letters.length > 0 && letters.filter((c) => RTL.test(c)).length / letters.length > 0.3;
}

/** Breaks one paragraph into lines no wider than `max`. */
export function wrap(paragraph: string, max: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of paragraph.split(/(?<=\s)/)) {
    if (line && measure((line + word).trimEnd()) > max) {
      lines.push(line.trimEnd());
      line = "";
    }
    if (measure(word.trimEnd()) > max) {
      for (const c of word) {
        if (line && measure(line + c) > max) { lines.push(line); line = ""; }
        line += c;
      }
    } else line += word;
  }
  lines.push(line.trimEnd());
  return lines;
}

export function asText(letter: Letter, when = new Date()): string {
  const date = when.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  return [date, salutationOf(letter.recipient), letter.prompt, letter.body].filter(Boolean).join("\n\n") + "\n";
}

export const isBlank = (l: Letter) => l.body.trim() === "";
