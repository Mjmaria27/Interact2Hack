import type { Metadata } from "next";
import { Big_Shoulders, Sora } from "next/font/google";
import "@/styles/tokens.css";
import "./globals.css";
import "@/styles/staff.css";
import "@/styles/components.css";

// Big Shoulders Display (brand board) se publica hoy en Google Fonts como «Big Shoulders», variable con eje opsz;
// el corte Display se obtiene con opsz 72 (ver components.css). Sora: 400, 600 y 700 (DESIGN.md §4.4).
const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
  variable: "--font-big-shoulders",
  display: "swap",
});
const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-sora",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Interact2Hack Staff",
  description: "Plataforma de coordinación del staff de Interact2Hack",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${bigShoulders.variable} ${sora.variable}`}>
      <body>
        <a href="#contenido" className="i2h-saltar">
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}
