"use client";

import { goTo } from "@/lib/go";

/** The signature at the bottom of the letter. */
export function CreatorFooter() {
  return (
    <>
      <section className="last-verse" data-sky="1,1" aria-label="What Raakh means">
        <p data-rise>Some things are meant to be remembered.</p>
        <p data-rise>Some things are meant to be forgiven.</p>
        <p data-rise>Some things are meant to be felt.</p>
        <p data-rise>And some things are meant to become RAAKH.</p>
        <button type="button" className="text-button" data-rise onClick={() => goTo("write")}>Write another letter</button>
      </section>
      <footer className="signature">
        <p className="signature-name">RAAKH <span aria-hidden="true">·</span> <span lang="ur" dir="rtl" className="urdu">راکھ</span></p>
        <p className="signature-line">Some things deserve an ending, not an explanation.</p>
        <p lang="ur" dir="rtl" className="urdu for-you">فقط آپ کے لیے</p>
        <p className="signed">— Izza Eiman</p>
        <a href="mailto:izzaeiman0@gmail.com">izzaeiman0@gmail.com</a>
      </footer>
    </>
  );
}
