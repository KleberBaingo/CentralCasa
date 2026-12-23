import { expect, test } from "@playwright/test";
import { OWNER } from "./global-setup";
import { login } from "./helpers";

// Regressão do travamento: sair do Início para qualquer tela e voltar.
test("navega do Início para todas as telas e volta", async ({ page, isMobile }) => {
  await login(page, OWNER.email, OWNER.password);
  const nav = isMobile ? page.locator("nav.fixed") : page.locator("aside nav");
  for (const [name, path] of [
    ["Tarefas", "/tarefas"],
    ["Hábitos", "/habitos"],
    ["Agenda", "/agenda"],
    ["Conteúdo", "/conteudo"],
  ] as const) {
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(path));
    await nav.getByRole("link", { name: "Início" }).click();
    await expect(page).toHaveURL("/");
  }
});
