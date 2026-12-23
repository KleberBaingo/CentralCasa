# Central 🌰

App pessoal para organizar **tarefas, hábitos, agenda e conteúdo**, inspirado na CentralPinhal.
Roda como site e pode ser **instalado no celular e no computador** (PWA).

**Stack:** Next.js 15 (React + TypeScript) · Tailwind CSS 4 · Postgres + Drizzle ORM · Better Auth · Vercel + Neon

---

## 1. O que instalar no seu computador (uma vez só)

- [Node.js 22 LTS](https://nodejs.org)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) — para o banco de dados local
- [Git](https://git-scm.com) e uma conta no [GitHub](https://github.com)
- Editor: [VS Code](https://code.visualstudio.com) (ou o Claude Code, se quiser programar com IA)

## 2. Rodar localmente

```bash
# dentro da pasta do projeto
npm install
cp .env.example .env        # no Windows (PowerShell): copy .env.example .env
```

Abra o `.env` e troque o `BETTER_AUTH_SECRET` por um texto longo e aleatório
(pode gerar com `npx @better-auth/cli secret`).

```bash
npm run db:up        # sobe o Postgres no Docker
npm run db:push      # cria as tabelas no banco
npm run dev          # inicia o app
```

Abra **http://localhost:3000**, clique em **“Primeiro acesso? Criar conta”** e cadastre-se.
Depois, mude `ALLOW_SIGNUP=false` no `.env` para fechar o cadastro.

> Para ver e editar os dados direto no banco: `npm run db:studio`

## 3. Publicar na Vercel

1. **Suba o código para o GitHub** (repositório privado):
   ```bash
   git init && git add . && git commit -m "Fase 1: base do app"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/central.git
   git push -u origin main
   ```
2. **Crie o banco no [Neon](https://neon.tech)** (plano grátis), região *São Paulo* se houver,
   ou *US East*. Copie a *connection string* **pooled** (tem `-pooler` no endereço).
3. **Crie as tabelas no Neon** (do seu computador, uma vez):
   ```bash
   DATABASE_URL="cole-a-url-do-neon" npm run db:push
   ```
   No Windows (PowerShell): `$env:DATABASE_URL="..."; npm run db:push`
4. **Na [Vercel](https://vercel.com)** → *Add New Project* → importe o repositório e, em
   *Environment Variables*, preencha:

   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | URL do Neon |
   | `BETTER_AUTH_SECRET` | um segredo **diferente** do local |
   | `BETTER_AUTH_URL` | `https://SEU-PROJETO.vercel.app` |
   | `ALLOW_SIGNUP` | `true` (só até criar sua conta) |
   | `APP_TIMEZONE` | `America/Sao_Paulo` |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | e-mail para "Esqueci minha senha" (veja `.env.example`) |

5. Clique em **Deploy**. Crie sua conta no endereço publicado, depois troque
   `ALLOW_SIGNUP` para `false` e faça *Redeploy*.

A partir daí, **cada `git push` publica a versão nova automaticamente.**

## 4. Instalar como app

- **iPhone (Safari):** Compartilhar → *Adicionar à Tela de Início*
- **Android (Chrome):** menu ⋮ → *Instalar app*
- **Mac/Windows (Chrome/Edge):** ícone de instalar na barra de endereço

## 5. Estrutura do projeto

```
src/
  app/
    (app)/            → telas protegidas por login (com a sidebar)
      page.tsx        → Início (resumo do dia)
      tarefas/ habitos/ agenda/ conteudo/
    login/            → tela de entrar / criar conta
    api/auth/         → rotas do login (Better Auth)
    manifest.ts       → configuração de PWA
    globals.css       → cores e fontes do tema
  components/         → sidebar, cabeçalhos, peças visuais
  db/
    schema.ts         → TODAS as tabelas do banco
    index.ts          → conexão
  lib/                → login, sessão, datas
```

**Mudou o `schema.ts`?** Rode `npm run db:push` (local) e o mesmo comando com a URL do Neon.
Quando o app estiver em uso de verdade, passaremos a usar migrações (`db:generate` + `db:migrate`).

## 6. Casa compartilhada

Em **Ajustes** (engrenagem), quem criou a casa gera um **link de convite** (vale 7 dias, uso único).
A pessoa convidada cria a conta pelo link e passa a ver e editar **tudo** — tarefas, agenda, hábitos,
conteúdo e campanhas. O cadastro pela tela de login continua fechado (`ALLOW_SIGNUP=false`).

Tecnicamente: os dados ficam gravados com o id do dono da casa; `requireUser()` (src/lib/session.ts)
devolve esse id em `id` e quem está usando em `actorId`.

## 7. Testes automáticos

```bash
npm run build
npm run test:e2e      # sobe o app, cria usuários de teste (@e2e.test) e testa no computador e no celular
```

Cobrem: navegação a partir do Início, cadastro só por convite, casa compartilhada e campanhas de publi.

## 8. Como as mudanças entram no ar

Toda mudança chega como **Pull Request** no GitHub. A Vercel gera um link de **prévia** do PR para testar.
Depois de aprovar, faça o **merge** na `main` — aí a versão vai para produção automaticamente.

O **guia de uso** fica em [`docs/GUIA.md`](docs/GUIA.md) e aparece no app em **Ajuda** (ícone ? na barra lateral
ou em Ajustes). Toda novidade atualiza o guia.

## 9. Roadmap

- [x] **Fase 1 — Fundação:** login, banco, layout, tema, PWA, Início com resumo
- [x] **Fase 2 — Tarefas:** semana por dia/período, arrastar e soltar, checklist, projetos, repetição
- [x] **Fase 3 — Agenda:** mês e semana com horários, compromissos repetidos, prazos das tarefas, mini calendário no Início
- [x] **Fase 4 — Hábitos:** check diário, contagem, sequência e recorde, visão do mês
- [x] **Fase 5 — Conteúdo:** kanban por etapa, plataformas, calendário editorial, resumo, posts na Agenda
- [x] **Fase 5.1 — Criadora:** casa compartilhada por convite, "quem faz", Kwai e formatos, prazo e checklist de itens por post, campanhas/publis com entregáveis, aprovação da marca e cachê, prazos e pagamentos na Agenda, exportar dados
- [ ] **Fase 6 — Extras:** notificações, Google Calendar, Financeiro, Segundo cérebro
