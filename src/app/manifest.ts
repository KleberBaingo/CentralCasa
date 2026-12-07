import type { MetadataRoute } from "next";

// Permite "instalar" o app no celular e no computador (PWA).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Central",
    short_name: "Central",
    description: "Tarefas, hábitos, agenda e conteúdo num lugar só.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f1e5",
    theme_color: "#f7f1e5",
    lang: "pt-BR",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
