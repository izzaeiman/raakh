import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/eb-garamond/latin-400-italic.css";
import "@fontsource/eb-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/libre-baskerville/latin-400.css";
import "@fontsource/libre-baskerville/latin-400-italic.css";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource/noto-nastaliq-urdu/arabic-400.css";
import "@fontsource/noto-nastaliq-urdu/extra-400.css";
import "@fontsource/homemade-apple/latin-400.css";
import "@fontsource/la-belle-aurore/latin-400.css";
import "@fontsource/reenie-beanie/latin-400.css";
import "@fontsource/special-elite/latin-400.css";
import "./globals.css";

const description = "A quiet place to write what you never got to say, choose a song, and let it go. No accounts, nothing sent, nothing kept unless you ask.";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: host ? new URL(`https://${host}`) : undefined,
  title: "Raakh راکھ, the art of letting go",
  description,
  authors: [{ name: "Izza Eiman" }],
  openGraph: { title: "Raakh راکھ", description, type: "website", siteName: "Raakh" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#171513", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
