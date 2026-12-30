"use client";

import { PROMPTS } from "@/lib/letter";
import { goTo } from "@/lib/go";
import { useRaakh } from "@/state/raakh";

/** Scene two: name it before letting it go. */
export function EmotionalPromptSelector() {
  const { letter, write } = useRaakh();
  const choose = (prompt: string) => { write({ prompt }); goTo("write"); };
  return (
    <section id="acknowledge" tabIndex={-1} data-sky="0.2,0.42" className="acknowledge" aria-labelledby="acknowledge-title">
      <h2 id="acknowledge-title" className="line" data-rise>Before you let something go, allow yourself to acknowledge it.</h2>
      <ul className="prompts" data-rise>
        {PROMPTS.map((p) => (
          <li key={p}><button type="button" aria-pressed={letter.prompt === p} onClick={() => choose(p)}><span>{p}</span></button></li>
        ))}
      </ul>
      <p className="quiet" data-rise>
        Choose one and it becomes your first line, or{" "}
        <button type="button" className="text-button" onClick={() => choose("")}>write freely</button>.
      </p>
    </section>
  );
}
