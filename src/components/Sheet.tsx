import type { CSSProperties, ReactNode } from "react";
import { paperOf, paperSrc, type PaperId } from "@/lib/letter";

/** A sheet of real-looking paper that grows with whatever is written on it. */
export function Sheet({ paper, children, className = "" }: { paper: PaperId; children: ReactNode; className?: string }) {
  const p = paperOf(paper);
  const style = { "--ink": p.ink, "--ink-soft": p.soft, "--paper": p.base } as CSSProperties;
  return (
    <div className={`sheet ${className}`} data-paper={paper} style={style}>
      <div className="sheet-paper" aria-hidden="true" style={{ backgroundImage: `url("${paperSrc(paper)}")` }} />
      <div className="sheet-words">{children}</div>
    </div>
  );
}
