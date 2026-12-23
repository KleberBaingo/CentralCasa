# CentralCasa — instruções para o Claude

## Fluxo de entrega (obrigatório)

- **Nunca** faça commit ou push direto na `main`.
- Para cada mudança: crie uma branch (`feat/…`, `fix/…`, `docs/…`), faça os commits, envie a branch
  e **abra um Pull Request** para a `main`.
- A Vercel cria um **link de prévia** para cada PR. Passe esse link para o Kleber testar (inclusive no celular).
- Só o Kleber faz o merge. Depois do merge, a `main` vai para produção sozinha (centralcasa-six.vercel.app).
- Antes de abrir o PR: `npx tsc --noEmit`, `npm run build` e `npm run test:e2e` precisam passar.
- **Guia de uso:** toda mudança ou novidade que a pessoa usuária percebe atualiza `docs/GUIA.md`
  (a seção da tela correspondente + uma linha em "Novidades" com a data). Texto simples, curto, em passos.
  O guia aparece no app em /ajuda. PR sem atualização do guia está incompleto.
- Mudou o banco (`src/db/schema.ts`)? Gere a migração com `npm run db:generate` e inclua os arquivos de `drizzle/` no PR.

## Contexto

- App pessoal da casa (Kleber e esposa, criadora de conteúdo). Tudo em português do Brasil.
- Casa compartilhada: `requireUser()` devolve em `id` o dono da casa (todos os dados usam esse id)
  e em `actorId` quem está usando. Veja `src/lib/session.ts`.
- Visual: creme, terracota e verde-musgo; títulos em Instrument Serif. Mantenha o estilo existente.
