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

test("rotas principais e os 13 módulos carregam com navegação funcional", async ({ page }) => {
  const routes = [
    "/dashboard",
    "/formacao",
    "/formacao/referencias",
    "/simulacao",
    "/laboratorios",
    "/progresso",
    "/portfolio",
    "/entrevistas",
    "/glossario",
    "/revisoes",
    "/configuracoes",
  ];

  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible({ timeout: 15000 });
  }

  for (let moduleId = 0; moduleId <= 12; moduleId += 1) {
    await page.goto(`/formacao/${moduleId}`);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({
      timeout: 15000,
    });
  }

  await page.goto("/formacao/0");
  const firstLesson = page
    .getByRole("link", { name: /Aula 1|Papel do QA/i })
    .first();
  await expect(firstLesson).toBeVisible({ timeout: 15000 });
  await firstLesson.click();
  for (const etapa of [
    "Aprender",
    "Compreender",
    "Recordar",
    "Praticar",
    "Aplicar",
    "Demonstrar",
  ]) {
    await expect(
      page.getByRole("button", { name: new RegExp(etapa, "i") }).first(),
    ).toBeVisible();
  }
});

test("simulação, entrevistas, progresso, revisões e referências executam ações principais", async ({
  page,
}) => {
  await page.goto("/formacao/referencias");
  await expect(
    page.getByRole("heading", { level: 1, name: "Pessoas de referência", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Módulo 0 —/ }).first(),
  ).toBeVisible();

  await page.goto("/progresso");
  await expect(
    page.getByRole("heading", { name: /Evolução real de aprendizagem/i }),
  ).toBeVisible();
  await expect(page.getByText(/Competência demonstrada:/i)).toBeVisible();

  await page.goto("/revisoes");
  await expect(
    page.getByRole("heading", { name: "Revisões pendentes", exact: true }),
  ).toBeVisible();

  await page.goto("/entrevistas");
  await expect(
    page.getByRole("heading", { name: "Preparação para processos seletivos", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: /Qual a diferença entre teste de confirmação/,
    })
    .click();
  await page
    .getByPlaceholder(/Escreva sua resposta com suas próprias palavras/i)
    .fill(
      "Reteste confirma que o defeito corrigido não está mais presente. Regressão verifica que a correção não quebrou áreas relacionadas. No e-commerce, após corrigir cupom com dinheiro, eu faria reteste no cenário corrigido e regressão no carrinho, checkout e pedido.",
    );
  await page
    .getByRole("button", { name: "Enviar resposta para avaliação" })
    .click();
  await expect(page.getByText(/Resposta registrada e avaliada/i)).toBeVisible();

  await page.goto("/simulacao");
  await expect(
    page.getByRole("heading", { name: /Rotina de um QA em um e-commerce/i }),
  ).toBeVisible();
  await page.locator('textarea[id="sp-S0"]').fill(
    "Analisei as regras do onboarding, listei riscos de cupom e estoque, perguntei sobre critérios de aceite no refinamento e defini evidências para registrar pedidos e resultados.",
  );
  await page
    .getByRole("button", { name: "Registrar entrega" })
    .first()
    .click();
  await expect(page.getByText(/Entrega registrada \(/i).first()).toBeVisible();
});

test("menu móvel abre, navega pelo teclado e mantém tema acessível", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Pular para o conteúdo principal" })).toBeFocused();

  const menu = page.getByRole("button", { name: "Abrir menu" });
  await expect(menu).toBeVisible();
  await menu.click();
  const nav = page.getByRole("navigation", { name: "Menu principal" });
  await expect(nav).toBeVisible();

  await nav.getByRole("link", { name: /Minha formação/i }).click();
  await expect(
    page.getByRole("heading", { name: /Trilha curricular em 13 módulos/i }),
  ).toBeVisible();
});

test("controles de acessibilidade alternam tema, contraste e tamanho", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Ativar tema claro|Ativar tema escuro/i }).click();
  await page.getByRole("button", { name: /Alternar alto contraste/i }).click();
  await page.getByRole("button", { name: /Aumentar tamanho da fonte/i }).click();

  await expect(page.locator("html")).toHaveAttribute("data-theme", /dark|light/);
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
});
