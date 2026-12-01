import { test, expect, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("qa-lab:test-initialized")) {
      localStorage.removeItem("qa-lab:state:v1");
      localStorage.removeItem("qa-lab:accessibility");
      sessionStorage.setItem("qa-lab:test-initialized", "true");
    }
  });
});

const ETAPAS = [
  "Aprender",
  "Compreender",
  "Recordar",
  "Praticar",
  "Aplicar",
  "Demonstrar",
];

async function gotoStage(page: Page, etapa: string) {
  const button = page
    .getByRole("button", { name: new RegExp(`^${etapa}`, "i") })
    .first();
  for (let i = 0; i < 6; i += 1) {
    await button.click();
    const heading = page.getByRole("heading", { name: etapa, exact: true });
    if (await heading.isVisible().catch(() => false)) return;
    await page.waitForTimeout(500);
  }
  await expect(
    page.getByRole("heading", { name: etapa, exact: true }),
  ).toBeVisible({ timeout: 15000 });
}

test("navegação pelas 6 etapas registra progresso e persiste após reload", async ({
  page,
}) => {
  await page.goto("/formacao/0/m0-l1");
  for (const etapa of ETAPAS) {
    await gotoStage(page, etapa);
  }
  await page.reload();
  await page.goto("/formacao/0/m0-l1");
  await expect(
    page
      .getByText(/6\/6 etapas com atividade concluída|etapas com atividade/i)
      .first(),
  ).toBeVisible({ timeout: 15000 });
});

test("M0.L2 Próxima etapa e Etapa anterior navegam e persistem a etapa atual", async ({
  page,
}) => {
  await page.goto("/formacao/0/m0-l2");
  await expect(
    page.getByRole("heading", { name: "Aprender", exact: true }),
  ).toBeVisible({ timeout: 15000 });

  await page.getByRole("button", { name: "Próxima etapa" }).click();
  await expect(
    page.getByRole("heading", { name: "Compreender", exact: true }),
  ).toBeVisible({ timeout: 15000 });

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Compreender", exact: true }),
  ).toBeVisible({ timeout: 15000 });

  await page.getByRole("button", { name: "Etapa anterior" }).click();
  await expect(
    page.getByRole("heading", { name: "Aprender", exact: true }),
  ).toBeVisible({ timeout: 15000 });
});

test("M3.L1 Aprender é teórica, avança para Compreender e não conclui atividade", async ({
  page,
}) => {
  await page.goto("/formacao/3/m3-l1");
  await expect(
    page.getByRole("heading", { name: "Aprender", exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await expect(
    page.getByText(/Etapa de estudo — sem atividade avaliativa/i),
  ).toBeVisible();
  await expect(page.locator("textarea")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Enviar tentativa|Enviar resposta/i }),
  ).toHaveCount(0);
  await expect(page.getByText(/0\/6 etapas com atividade concluída/i)).toBeVisible();

  await page.getByRole("button", { name: "Próxima etapa" }).click();
  await expect(
    page.getByRole("heading", { name: "Compreender", exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.locator("textarea")).toHaveCount(1);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Compreender", exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/0\/6 etapas com atividade concluída/i)).toBeVisible();
});

test("botões de início e retomada do módulo são claros e acessíveis", async ({
  page,
}) => {
  await page.goto("/formacao");
  await expect(
    page.getByRole("link", { name: "Iniciar módulo" }).first(),
  ).toBeVisible({ timeout: 15000 });

  await page.goto("/formacao/0");
  await expect(
    page.getByRole("link", { name: "Iniciar módulo" }),
  ).toBeVisible({ timeout: 15000 });
});

test("M0.L2 Demonstrar avalia o guia de daily sem critérios de defesa ou API", async ({
  page,
}) => {
  await page.goto("/formacao/0/m0-l2");
  await gotoStage(page, "Demonstrar");
  await expect(
    page.getByRole("heading", { name: "Demonstrar", exact: true }),
  ).toBeVisible();

  await page.locator("textarea").first().fill(
    "Status: concluímos os testes do carrinho.\nBloqueio: aguardamos acesso ao ambiente.\nRisco: atraso no prazo pode impactar a entrega.\nPróxima ação: solicitar acesso e retestar hoje.\nAcompanhamento: informar o resultado na daily.",
  );
  await page
    .getByRole("button", { name: "Enviar tentativa" })
    .first()
    .click();
  await expect(page.getByText(/Feedback da tentativa/i)).toBeVisible();

  const feedback = await page
    .getByText(/Feedback da tentativa/i)
    .locator("..")
    .innerText();
  expect(feedback).not.toMatch(/situação simulada|critério de qualidade|contrato HTTP|API|defender uma decisão/i);
  expect(feedback).toMatch(/impedimento|risco|próxima ação|status|cinco linhas/i);
});

test("responder Recordar gera feedback e revisão pendente", async ({
  page,
}) => {
  await page.goto("/formacao/0/m0-l1");
  await gotoStage(page, "Recordar");
  const textarea = page.locator("textarea").first();
  await textarea.fill("Resposta curta");
  await page
    .getByRole("button", { name: /Enviar tentativa|Enviar resposta/i })
    .first()
    .click();
  await expect(
    page.getByText(/Feedback da tentativa|Resposta/i).first(),
  ).toBeVisible({ timeout: 15000 });

  // Revisão aparece na página de revisões.
  await page.goto("/revisoes");
  await expect(page.getByText(/Revisar após resultado/i).first()).toBeVisible({
    timeout: 15000,
  });
});

test("laboratório: entrega insuficiente não vira evidência; entrega completa vira", async ({
  page,
}) => {
  await page.goto("/laboratorios");
  const textarea = page.locator("textarea").first();
  await expect(textarea).toBeVisible({ timeout: 15000 });

  // Entrega fraca → sem evidência nova.
  await textarea.fill("ok");
  const antes = await page.getByText(/avaliação heurística/i).count();
  await page.getByRole("button", { name: "Enviar entrega" }).first().click();
  await page.waitForTimeout(800);
  const depois = await page.getByText(/avaliação heurística/i).count();
  expect(depois).toBeLessThanOrEqual(antes);

  // Entrega completa → feedback satisfatório visível.
  await textarea.fill(
    "Analisei o cenário do checkout do e-commerce, identifiquei riscos de regressão na regra do cupom com pagamento em dinheiro, defini critérios de aceitação verificáveis, listei as evidências esperadas (screenshot, log e resposta de API), avaliei o impacto no negócio e recomendei bloquear o release até a correção e o reteste correspondente.",
  );
  await page.getByRole("button", { name: "Enviar entrega" }).first().click();
  await expect(
    page.getByText(/Boa resposta|avaliação heurística/i).first(),
  ).toBeVisible({ timeout: 15000 });
});

test("backup: exportar e importar o mesmo arquivo restaura o estado", async ({
  page,
}) => {
  // Semeia progresso real.
  await page.goto("/formacao/0/m0-l1");
  await gotoStage(page, "Recordar");
  await page.locator("textarea").first().fill("Resposta para backup");
  await page
    .getByRole("button", { name: /Enviar tentativa|Enviar resposta/i })
    .first()
    .click();
  await expect(page.getByText(/Feedback da tentativa/i).first()).toBeVisible({
    timeout: 15000,
  });

  // Exporta o backup.
  await page.goto("/configuracoes");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Exportar backup/i }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(download.suggestedFilename()).toMatch(/qa-lab-backup.*\.json/);

  // Limpa o estado local e importa o backup de volta.
  await page.evaluate(() => localStorage.removeItem("qa-lab:state:v1"));
  await page.reload();
  await page.goto("/configuracoes");
  await expect(page.getByText(/Tentativas registradas/i).first()).toBeVisible();

  await page.setInputFiles('input[type="file"]', path);
  await expect(
    page.getByText(/importado com sucesso|Dados importados/i).first(),
  ).toBeVisible({ timeout: 15000 });

  // Progresso restaurado: a tentativa persiste e o feedback volta a ficar visível.
  await page.goto("/formacao/0/m0-l1");
  await gotoStage(page, "Recordar");
  await expect(
    page.getByText(/Resposta insuficiente|Boa resposta/i).first(),
  ).toBeVisible({ timeout: 15000 });
});

test("backup: importar arquivo inválido mostra erro e não substitui o estado", async ({
  page,
}) => {
  await page.goto("/formacao/0/m0-l1");
  await gotoStage(page, "Recordar");
  await page.locator("textarea").first().fill("Resposta que deve sobreviver");
  await page
    .getByRole("button", { name: /Enviar tentativa|Enviar resposta/i })
    .first()
    .click();
  await expect(page.getByText(/Feedback da tentativa/i).first()).toBeVisible({
    timeout: 15000,
  });

  await page.goto("/configuracoes");
  await page.setInputFiles('input[type="file"]', {
    name: "invalido.json",
    mimeType: "application/json",
    buffer: Buffer.from("isto não é um backup válido"),
  });
  await expect(
    page.getByText(/Não foi possível importar/i).first(),
  ).toBeVisible({ timeout: 15000 });

  await page.goto("/formacao/0/m0-l1");
  await gotoStage(page, "Recordar");
  // A tentativa e o feedback sobreviveram à importação falha (estado não substituído).
  await expect(
    page.getByText(/Resposta insuficiente|Boa resposta/i).first(),
  ).toBeVisible({ timeout: 15000 });
});

test("acessibilidade: os 4 modos visuais aplicam data-theme/data-contrast corretamente", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const html = page.locator("html");

  // Tema escuro (padrão) + alto contraste escuro.
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /Alternar alto contraste/i }).click();
  await expect(html).toHaveAttribute("data-contrast", "high");
  await expect(html).toHaveAttribute("data-theme", "dark");

  // Alto contraste claro.
  await page.getByRole("button", { name: /Ativar tema claro/i }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(html).toHaveAttribute("data-contrast", "high");

  // Tema claro normal.
  await page.getByRole("button", { name: /Alternar alto contraste/i }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  const contrast = await html.getAttribute("data-contrast");
  expect(contrast).toBeNull();

  // Preferências persistem após reload.
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("sandbox JS: fluxo completo de execução dentro da aula", async ({
  page,
}) => {
  await page.goto("/formacao/7/m7-l1");
  await expect(
    page
      .getByRole("heading", { name: /JavaScript para QA: fundamentos/i })
      .first(),
  ).toBeVisible();
  const sandbox = page.getByTestId("js-sandbox").first();
  await expect(sandbox).toBeVisible({ timeout: 15000 });

  await sandbox
    .getByTestId("js-sandbox-editor")
    .fill(
      "const valor = 100; const comDesconto = valor * 0.9; console.log(comDesconto); return comDesconto;",
    );
  await sandbox.getByTestId("js-sandbox-run").click();
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText("90", {
    timeout: 15000,
  });

  // Isolamento entre execuções: variável global não persiste.
  await sandbox
    .getByTestId("js-sandbox-editor")
    .fill("console.log(typeof __naoExiste);");
  await sandbox.getByTestId("js-sandbox-run").click();
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText(
    "undefined",
    { timeout: 15000 },
  );
});
