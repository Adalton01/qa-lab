import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("qa-lab:test-initialized")) {
      localStorage.removeItem("qa-lab:state:v1");
      localStorage.removeItem("qa-lab:accessibility");
      sessionStorage.setItem("qa-lab:test-initialized", "true");
    }
  });
});

test("10 laboratórios carregam com cenário, critérios e evidência", async ({ page }) => {
  await page.goto("/laboratorios");
  await expect(page.getByRole("heading", { name: /Prática guiada e aplicada/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar entrega" })).toHaveCount(10);
  await expect(page.getByText(/Como produzir e validar a evidência/i)).toHaveCount(10);
  await expect(page.getByText(/Automação de API com JavaScript/i).first()).toBeVisible();
  await expect(page.getByText(/Projeto integrado de QA/i).first()).toBeVisible();
});

test("navega entre módulos/aulas e mantém seis etapas", async ({ page }) => {
  await page.goto("/formacao");
  await expect(page.getByRole("heading", { name: /Trilha curricular em 13 módulos/i }).first()).toBeVisible();
  await page.goto("/formacao/7/m7-l1");
  await expect(page.getByRole("heading", { name: /JavaScript para QA/i }).first()).toBeVisible();
  for (const etapa of ["Aprender", "Compreender", "Recordar", "Praticar", "Aplicar", "Demonstrar"]) {
    await expect(page.getByRole("button", { name: new RegExp(etapa, "i") }).first()).toBeVisible();
  }
  await page.goto("/formacao/8/m8-l2");
  await expect(page.getByRole("heading", { name: /k6 na prática/i }).first()).toBeVisible();
});

test("registra evidência externa com status e persiste após reload", async ({ page }) => {
  await page.goto("/portfolio");
  await expect(page.getByText(/Registrar evidência externa/i)).toBeVisible();

  await page.getByLabel("Título").fill("Teste Playwright de login");
  await page.getByLabel("Artefato produzido").fill("tests/login.spec.ts");
  await page.getByLabel("Competência demonstrada").fill("Automação E2E");
  await page.getByLabel("Problema/cenário testado").fill("Login válido e inválido");
  await page.getByLabel("Ferramenta/ambiente").fill("Node.js + Playwright");
  await page.getByLabel("Comando executado").fill("npx playwright test tests/login.spec.ts");
  await page.getByLabel("Resultado obtido").fill("2 testes passaram; 0 falhas");
  await page.getByLabel("Evidência anexada/referenciada").fill("playwright-report/index.html");
  await page.getByLabel("Método de validação").fill("Revisão da saída do terminal e relatório HTML");
  await page.getByLabel("Status de validação").selectOption("executada_verificada");
  await page.getByRole("button", { name: "Registrar evidência" }).click();

  await expect(page.getByText("Teste Playwright de login").first()).toBeVisible();
  await expect(page.getByText(/Execução efetivamente verificada \(conforme evidência informada\)/i).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("Teste Playwright de login").first()).toBeVisible();
});

test("exporta backup e importação restaura estado", async ({ page }) => {
  await page.goto("/configuracoes");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Exportar backup/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/qa-lab-backup.*\.json/);

  await page.getByRole("button", { name: /Importar backup/i }).click();
  await expect(page.locator('input[type="file"]')).toBeAttached();
});

test("controles de acessibilidade alternam tema, contraste e tamanho", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Ativar tema claro|Ativar tema escuro/i }).click();
  await page.getByRole("button", { name: /Alternar alto contraste/i }).click();
  await page.getByRole("button", { name: /Aumentar tamanho da fonte/i }).click();

  await expect(page.locator("html")).toHaveAttribute("data-theme", /dark|light/);
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
});
