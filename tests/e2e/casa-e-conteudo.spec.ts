import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { MEMBER, OUTBOX, OWNER } from "./global-setup";
import { login } from "./helpers";

test.describe.configure({ mode: "serial" });

let inviteLink = "";

test("cadastro sem convite é bloqueado", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Primeiro acesso? Criar conta" }).click();
  await page.fill("input[name=name]", "Intruso");
  await page.fill("input[name=email]", "intruso@e2e.test");
  await page.fill("input[name=password]", "senha12345");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText(/Cadastro fechado/)).toBeVisible();
});

test("dono cria uma tarefa e gera convite", async ({ page }) => {
  await login(page, OWNER.email, OWNER.password);
  await page.goto("/tarefas?nova=1");
  await page.getByPlaceholder("O que precisa ser feito?").fill("Comprar presente da sogra");
  await page.getByRole("button", { name: "Criar tarefa" }).click();
  await expect(page.getByText("Comprar presente da sogra")).toBeVisible();

  await page.goto("/ajustes");
  await page.getByRole("button", { name: "Gerar link de convite" }).click();
  const linkText = page.locator("p.font-mono").filter({ hasText: "/convite/" }).first();
  await expect(linkText).toBeVisible();
  inviteLink = (await linkText.textContent())!.trim();
});

test("esposa entra pelo convite e vê os mesmos dados", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(new URL(inviteLink).pathname);
  await expect(page.getByText(/convidou você/)).toBeVisible();
  await page.fill("input[name=name]", MEMBER.name);
  await page.fill("input[name=email]", MEMBER.email);
  await page.fill("input[name=password]", MEMBER.password);
  await page.getByRole("button", { name: "Criar conta e entrar" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: /Boa (tarde|noite|dia), Esposa/ })).toBeVisible();

  await page.goto("/tarefas");
  await expect(page.getByText("Comprar presente da sogra")).toBeVisible();

  await page.goto("/ajustes");
  await expect(page.getByText("Dono Teste")).toBeVisible();
  await expect(page.getByText("Esposa Teste (você)")).toBeVisible();
  // O convite não pode ser usado de novo.
  await page.goto(new URL(inviteLink).pathname);
  await expect(page.getByText(/expirou ou já foi usado/)).toBeVisible();
  await ctx.close();
});

test("campanha de publi com entregáveis, aprovação, checklist e pagamento", async ({ page }) => {
  await login(page, OWNER.email, OWNER.password);
  await page.goto("/conteudo?view=campanhas");
  await page.getByRole("button", { name: "Nova campanha" }).click();
  await page.getByPlaceholder("Nome da marca").fill("Natura");
  await page.getByPlaceholder(/Nome da campanha/).fill("Natal 2026");
  await page.getByPlaceholder("1.500,00").fill("1.500,00");
  await page.getByRole("button", { name: "Criar campanha" }).click();
  await expect(page.getByText("R$ 1.500,00").first()).toBeVisible();

  // Abre a campanha e adiciona 1 Reels + 3 Stories
  await page.locator("button.card", { hasText: "Natura" }).click();
  await page.getByRole("button", { name: "Entregável" }).click();
  await page.getByRole("button", { name: "Adicionar" }).click();
  await expect(page.getByText(/0\/1 publicados/)).toBeVisible();
  await page.getByRole("button", { name: "Entregável" }).click();
  await page.locator("form").getByRole("button", { name: "Stories", exact: true }).click();
  await page.locator("input[type=number]").fill("3");
  await page.getByRole("button", { name: "Adicionar 3" }).click();
  await expect(page.getByText(/0\/4 publicados/)).toBeVisible();

  // Abre o Reels: aprovação, checklist e quem faz
  await page.locator("form li button", { hasText: "Reels" }).click();
  await page.getByRole("button", { name: "Com a marca" }).click();
  await page.getByRole("button", { name: "+ Roupa" }).click();
  await page.getByRole("button", { name: "+ Produto da marca" }).click();
  await expect(page.getByText(/Checklist de itens · 0 de 2/)).toBeVisible();
  await page.getByRole("button", { name: "Esposa", exact: true }).click();
  await page.getByRole("button", { name: "Salvar" }).last().click();

  // Card no quadro de Etapas mostra campanha e aprovação
  await page.keyboard.press("Escape");
  await page.goto("/conteudo");
  const card = page.locator("button", { hasText: "Natura: Reels" }).first();
  await expect(card.getByText("PUBLI")).toBeVisible();
  await expect(card.getByText("Com a marca")).toBeVisible();
  await expect(card.getByText("0/2")).toBeVisible();
  await expect(card.getByTitle("Esposa Teste")).toBeVisible();

  // Marca como pago
  await page.goto("/conteudo?view=campanhas");
  await page.locator("button.card", { hasText: "Natura" }).click();
  await page.getByRole("button", { name: "Marcar como pago" }).click();
  await expect(page.getByText("✓ Pagamento recebido")).toBeVisible();
});

test("esqueci minha senha: recebe o link e cria senha nova", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await page.fill("input[name=email]", MEMBER.email);
  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(page.getByText(/enviamos um link/)).toBeVisible();

  // E-mail "enviado" (nos testes vai para um arquivo).
  const mails = (await readFile(OUTBOX, "utf8")).trim().split("\n").map((l) => JSON.parse(l));
  const mail = mails.reverse().find((m) => m.to === MEMBER.email);
  expect(mail.subject).toContain("Redefinir");
  const link = mail.text.match(/https?:\/\/\S+/)[0] as string;

  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.fill("input[name=password]", "novaSenha123");
  await page.fill("input[name=confirm]", "novaSenha123");
  await page.getByRole("button", { name: "Salvar senha nova" }).click();
  await expect(page.getByText(/Sua senha foi trocada/)).toBeVisible();

  // O mesmo link não funciona de novo.
  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.fill("input[name=password]", "outraSenha123");
  await page.fill("input[name=confirm]", "outraSenha123");
  await page.getByRole("button", { name: "Salvar senha nova" }).click();
  await expect(page.getByText(/expirou ou já foi usado/)).toBeVisible();

  await login(page, MEMBER.email, "novaSenha123");
});
