"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href],button:not([disabled]),textarea,input:not([disabled]),select,[tabindex="0"]';
/** Open dialogs, newest last. Only the newest one listens. */
const open: HTMLElement[] = [];

/** Keeps Tab inside a dialog, closes it on Escape, and returns focus afterwards. */
export function useFocusTrap(box: RefObject<HTMLElement | null>, onClose?: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    open.push(el);
    const before = document.activeElement as HTMLElement | null;
    (el.querySelector<HTMLElement>("[data-autofocus]") ?? el.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true });
    // Listens on the document, so it still works when the focused button has just been removed.
    const onKey = (e: KeyboardEvent) => {
      if (open[open.length - 1] !== el) return;
      const active = document.activeElement;
      const outside = active !== document.body && !el.contains(active); // the radio stays usable beside a room
      if (e.key === "Escape" && close.current && !outside) { e.preventDefault(); close.current(); return; }
      if (e.key !== "Tab" || outside) return;
      const all = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (!all.length) return;
      const first = all[0], last = all[all.length - 1];
      if (!el.contains(active) || (!e.shiftKey && active === last)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      open.splice(open.indexOf(el), 1);
      before?.focus?.({ preventScroll: true });
    };
  }, [box]);
}
