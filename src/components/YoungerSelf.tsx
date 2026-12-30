"use client";

import { useState } from "react";
import { goTo } from "@/lib/go";
import { directionOf, type Letter } from "@/lib/letter";
import { drawer } from "@/lib/storage";
import { useRaakh } from "@/state/raakh";
import { DownloadLetter } from "@/components/LetterPreview";
import { Sheet } from "@/components/Sheet";

const ASKS = [
  "What would you tell your younger self?",
  "What did you need to hear back then?",
  "What are you proud of yourself for surviving?",
  "What do you wish you had understood earlier?",
];

/** Four questions that gather into one letter. Answer any of them. */
export function YoungerSelf() {
  const { letter, write, enter } = useRaakh();
  const [answers, setAnswers] = useState<string[]>(ASKS.map(() => ""));
  const [said, setSaid] = useState("");
  const body = answers.map((a) => a.trim()).filter(Boolean).join("\n\n");
  const page: Letter = { recipient: "younger", prompt: "", body, paper: "letterpad", hand: "aurore" };
  const occupied = letter.body.trim() !== "";
  return (
    <div className="younger">
      <Sheet paper="letterpad" className="younger-sheet">
        <p className="younger-dear">Dear younger me,</p>
        {ASKS.map((ask, i) => (
          <label key={ask}>
            <span>{ask}</span>
            <textarea rows={3} dir={directionOf(answers[i])} value={answers[i]} onChange={(e) => { setSaid(""); setAnswers(answers.map((a, j) => (j === i ? e.target.value : a))); e.target.style.height = "auto"; e.target.style.height = `${e.target.scrollHeight}px`; }} />
          </label>
        ))}
      </Sheet>
      {body ? (
        <div className="desk-actions">
          <DownloadLetter letter={page} />
          <button type="button" className="quiet-button" onClick={() => setSaid(drawer.add(page) ? "It is in your memory drawer now, in this browser only." : "This browser would not store it. Please download it instead.")}>Keep it in the drawer</button>
          <button type="button" className="quiet-button" onClick={() => { write({ recipient: "younger", body: occupied ? `${letter.body}\n\n${body}` : body }); enter(null); setTimeout(() => goTo("write"), 60); }}>
            {occupied ? "Add it to the letter on the desk" : "Take it to the desk"}
          </button>
        </div>
      ) : <p className="quiet">Answer one, or all four. Leaving a question empty is an answer too.</p>}
      <p className="note" role="status">{said}</p>
    </div>
  );
}
