import { expect, type Page } from "@playwright/test";

/** Faz login; se cair na proteção contra muitas tentativas, espera e tenta de novo. */
export async function login(page: Page, email: string, password: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.goto("/login");
    await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    const ok = await page
      .waitForURL((u) => u.pathname === "/", { timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (ok) return;
    if (!(await page.getByText(/Muitas tentativas/).isVisible())) break;
    await page.waitForTimeout(11_000);
  }
  await expect(page).toHaveURL("/");
}
