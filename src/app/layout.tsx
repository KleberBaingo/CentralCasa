import type { Metadata, Viewport } from "next";
// Fontes embutidas no projeto (não dependem do Google Fonts).
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Central",
  description: "Tarefas, hábitos, agenda e conteúdo num lugar só.",
  appleWebApp: { capable: true, title: "Central", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f7f1e5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
