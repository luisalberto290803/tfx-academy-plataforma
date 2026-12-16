import type { Metadata, Viewport } from "next";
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

const DESCRIPCION = "Terminal macro, academia e ideas de trading en una sola sala.";

export const metadata: Metadata = {
  metadataBase: new URL("https://tfxmacrotrading.com"),
  title: "TFX Academy",
  description: DESCRIPCION,
  // Pestaña: el SVG cambia de color con el tema del navegador; ICO y PNG quedan de respaldo.
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  // Vista previa al compartir el enlace en WhatsApp y redes.
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: "TFX Academy",
    url: "/",
    title: "TFX Academy",
    description: DESCRIPCION,
    images: [{ url: "/og-tfx.jpg", width: 1200, height: 630, alt: "TFX Academy: opera con el contexto de la economía" }],
  },
  twitter: { card: "summary_large_image", title: "TFX Academy", description: DESCRIPCION, images: ["/og-tfx.jpg"] },
};

export const viewport: Viewport = { themeColor: "#0F1C2E" };

// Aplica el tema guardado antes de pintar, para que no parpadee al cargar.
const temaGuardado = `try{var t=localStorage.getItem('tfx-tema');if(t){document.documentElement.dataset.theme=t}if(localStorage.getItem('tfx-lado')==='corto'){document.documentElement.classList.add('tfx-corto')}}catch(e){}`;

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
