"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { directionOf, handOf, mostlyUrdu, PROMPTS, RECIPIENTS, salutationOf, type RecipientId } from "@/lib/letter";
import { useRaakh } from "@/state/raakh";
import { Sheet } from "@/components/Sheet";

/** How many of the newest characters are still "wet". */
const WET = 14;

/**
 * A real textarea, so typing, dictation, selection and screen readers all work
 * at full speed. Its own text is invisible; the same words are drawn beneath
 * it, where the last few letters darken like drying ink.
 */
export function LetterEditor() {
  const { letter, write, still } = useRaakh();
  const area = useRef<HTMLTextAreaElement>(null);
  const count = useRef(0);
  const [wetFrom, setWetFrom] = useState<number | null>(null);
  const hand = handOf(letter.hand);
  const urdu = mostlyUrdu(letter.body);

  const type = (value: string) => {
    const el = area.current!;
    const grew = value.length > letter.body.length && value.length - letter.body.length < 4;
    const atEnd = el.selectionStart === value.length;
    count.current += 1;
    setWetFrom(grew && atEnd && !still ? Math.max(0, value.length - WET) : null);
    write({ body: value });
  };

  useLayoutEffect(() => {
    const el = area.current!;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [letter.body, letter.hand, urdu]);

  // Joined scripts must not be cut into single letters, so Urdu dries a word at a time.
  const from = wetFrom === null ? letter.body.length : urdu ? letter.body.lastIndexOf(" ", letter.body.length - 2) + 1 : wetFrom;
  const dry = letter.body.slice(0, from);
  const wet = letter.body.slice(from);

  return (
    <Sheet paper={letter.paper} className={`editor ${urdu ? "is-urdu" : ""}`}>
      <div className="writing" style={{ "--hand": `"${hand.family}"`, "--hand-size": hand.size } as CSSProperties}>
        <div className="salutation">
          <span aria-hidden="true">{salutationOf(letter.recipient)}</span>
          <select aria-label="Who is this letter for?" value={letter.recipient} onChange={(e) => write({ recipient: e.target.value as RecipientId })}>
            {RECIPIENTS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </div>
        <div className="first-line">
          <span aria-hidden="true">{letter.prompt || "Choose a first line, if it helps"}</span>
          <select aria-label="First line of the letter" value={letter.prompt} onChange={(e) => write({ prompt: e.target.value })}>
            <option value="">No first line, I will write freely</option>
            {PROMPTS.map((p) => <option key={p} value={p}>{p}</option>)}
            {letter.prompt && !(PROMPTS as readonly string[]).includes(letter.prompt) && <option value={letter.prompt}>{letter.prompt}</option>}
          </select>
        </div>
        <div className="body">
          <div className="ink" aria-hidden="true" dir={directionOf(letter.body)}>
            {dry}
            {wet && (urdu
              ? <span className="wet" key={from}>{wet}</span>
              : [...wet].map((ch, i) => <span className="wet" key={from + i}>{ch}</span>))}
            {"\u200b"}
          </div>
          <textarea
            ref={area}
            dir={letter.body ? directionOf(letter.body) : "ltr"}
            rows={7}
            value={letter.body}
            onChange={(e) => type(e.target.value)}
            onBlur={() => setWetFrom(null)}
            aria-label="Your letter"
            placeholder="Start anywhere. It doesn't have to make sense. English, Roman Urdu, اردو, all of it belongs here."
          />
        </div>
      </div>
    </Sheet>
  );
}
