"use client";

import { useState } from "react";
import { goTo } from "@/lib/go";
import { useRaakh } from "@/state/raakh";

type Feel = "heavy" | "restless" | "tender" | "empty" | "unfinished" | "quiet";
const FEELS: Feel[] = ["heavy", "restless", "tender", "empty", "unfinished", "quiet"];

const WORDS: { ur: string; roman: string; means: string; prompt: string; feels: Feel[] }[] = [
  { ur: "خلش", roman: "khalish", means: "A small ache that stays, like a thorn you forget until you move.", prompt: "It is a small thing, and it still catches.", feels: ["unfinished", "restless"] },
  { ur: "ملال", roman: "malaal", means: "Regret with no anger left in it, only sadness.", prompt: "I am not angry any more. I am only sorry.", feels: ["heavy"] },
  { ur: "ہجر", roman: "hijr", means: "The time spent apart from someone you love, felt as a place you live in.", prompt: "This is what the days are like without you.", feels: ["empty", "heavy"] },
  { ur: "حسرت", roman: "hasrat", means: "Longing for something that never happened and now cannot.", prompt: "I keep missing something we never had.", feels: ["unfinished"] },
  { ur: "کسک", roman: "kasak", means: "The soreness that lingers after the pain itself has gone.", prompt: "It stopped hurting, mostly.", feels: ["tender"] },
  { ur: "انتظار", roman: "intezaar", means: "Waiting, even after you have stopped expecting anyone.", prompt: "I noticed I was still waiting.", feels: ["restless", "unfinished"] },
  { ur: "تنہائی", roman: "tanhai", means: "Being alone, which is sometimes loneliness and sometimes rest.", prompt: "When everyone leaves, what stays with me is this.", feels: ["empty", "quiet"] },
  { ur: "ضبط", roman: "zabt", means: "Holding yourself together so well that no one thinks to ask.", prompt: "Nobody knew, because I made sure of it.", feels: ["heavy", "quiet"] },
  { ur: "یاد", roman: "yaad", means: "A memory that arrives on its own, without being called.", prompt: "I was doing something ordinary when you came to mind.", feels: ["tender"] },
  { ur: "پچھتاوا", roman: "pachhtawa", means: "Wishing you could go back and do one thing differently.", prompt: "If I could have that day again, I would.", feels: ["heavy", "unfinished"] },
  { ur: "بے چینی", roman: "be-chaini", means: "Unrest with no clear reason, in the body as much as the mind.", prompt: "I cannot sit still tonight, and I think it is because of this.", feels: ["restless"] },
  { ur: "خاموشی", roman: "khamoshi", means: "Silence, especially the kind that is saying something.", prompt: "What I meant, when I said nothing, was this.", feels: ["quiet", "unfinished"] },
  { ur: "آس", roman: "aas", means: "A small hope kept alive without any evidence.", prompt: "I know better, and I still hope.", feels: ["tender"] },
  { ur: "رخصت", roman: "rukhsat", means: "Taking leave of someone, with permission and with blessing.", prompt: "I think it is time I let you go.", feels: ["tender", "quiet"] },
  { ur: "سکون", roman: "sukoon", means: "The calm when nothing inside you is arguing.", prompt: "For a moment today, everything was enough.", feels: ["quiet"] },
];

/** Urdu has words for things English only describes. Each one can begin a letter. */
export function UnsaidDictionary() {
  const { write, enter } = useRaakh();
  const [feel, setFeel] = useState<Feel | null>(null);
  const words = feel ? WORDS.filter((w) => w.feels.includes(feel)) : WORDS;
  const begin = (prompt: string) => { write({ prompt }); enter(null); setTimeout(() => goTo("write"), 60); };
  return (
    <div className="dictionary">
      <div className="feels" role="group" aria-label="Find a word by how it feels">
        <span>It feels</span>
        {FEELS.map((f) => <button key={f} type="button" className="quiet-button" aria-pressed={feel === f} onClick={() => setFeel(feel === f ? null : f)}>{f}</button>)}
      </div>
      <dl>
        {words.map((w) => (
          <div key={w.roman}>
            <dt><span lang="ur" dir="rtl" className="urdu">{w.ur}</span><i>{w.roman}</i></dt>
            <dd>{w.means}<button type="button" className="text-button" onClick={() => begin(w.prompt)}>&ldquo;{w.prompt}&rdquo;<span className="sr-only"> Begin a letter with this line</span></button></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
