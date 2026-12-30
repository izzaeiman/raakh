/** Scrolls to a scene and moves keyboard focus there too. */
export function goTo(id: string, instant = document.documentElement.dataset.still === "true") {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: instant ? "instant" : "smooth", block: "start" });
  el.focus({ preventScroll: true });
}
