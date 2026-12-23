import { readFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Ajuda · Central" };

/** Mostra o guia de uso (docs/GUIA.md) dentro do app. */
export default async function AjudaPage() {
  let html = "<p>Não foi possível carregar o guia.</p>";
  try {
    const md = await readFile(path.join(process.cwd(), "docs", "GUIA.md"), "utf8");
    // O título já aparece no cabeçalho da página.
    html = await marked.parse(md.replace(/^# .*\n/, ""));
  } catch {}

  return (
    <>
      <PageHeader title="Ajuda" subtitle="Como usar a Central" crumb="Ajuda" />
      <article className="guia card max-w-3xl p-6 md:p-8" dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
