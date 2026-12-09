import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Schibsted Grotesk servida desde la propia app (sin depender de Google Fonts).
const schibsted = localFont({
  src: [
    { path: "../node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2", weight: "400 900", style: "normal" },
    { path: "../node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-ext-wght-normal.woff2", weight: "400 900", style: "normal" },
  ],
  variable: "--font-schibsted",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TFX Academy",
  description: "Terminal macro, academia e ideas de trading.",
};

// Aplica el tema guardado antes de pintar, para que no parpadee al cargar.
const temaGuardado = `try{var t=localStorage.getItem('tfx-tema');if(t){document.documentElement.dataset.theme=t}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme="dark" className={schibsted.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaGuardado }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
