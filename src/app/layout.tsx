import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FocusSuite · Gestor de tareas",
  description: "Organiza tu día y tus proyectos en este navegador con FocusSuite.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
