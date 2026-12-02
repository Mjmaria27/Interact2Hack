import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Interact2Hack Staff",
  description: "Plataforma de coordinación del staff de Interact2Hack",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
