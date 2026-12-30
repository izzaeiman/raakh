"use client";

import { HANDS, PAPERS, paperSrc } from "@/lib/letter";
import { useRaakh } from "@/state/raakh";

export function PaperTextureSelector() {
  const { letter, write } = useRaakh();
  return (
    <div className="tray">
      <fieldset>
        <legend>Paper</legend>
        <div className="papers">
          {PAPERS.map((p) => (
            <label key={p.id} title={p.label}>
              <input type="radio" name="paper" value={p.id} checked={letter.paper === p.id} onChange={() => write({ paper: p.id })} />
              <span style={{ backgroundImage: `url("${paperSrc(p.id)}")` }} />
              <span className="sr-only">{p.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Handwriting</legend>
        <div className="hands">
          {HANDS.map((h) => (
            <label key={h.id}>
              <input type="radio" name="hand" value={h.id} checked={letter.hand === h.id} onChange={() => write({ hand: h.id })} />
              <span style={{ fontFamily: `"${h.family}"`, fontSize: h.size * 0.92 }}>{h.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
