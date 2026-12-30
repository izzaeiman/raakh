import { file } from "@/lib/base";

export default function NotFound() {
  return (
    <main className="lost">
      <span lang="ur" dir="rtl" className="urdu">راکھ</span>
      <h1 className="line">There&rsquo;s nothing left here.</h1>
      <a href={file("/")} className="text-button">Go back to Raakh</a>
    </main>
  );
}
