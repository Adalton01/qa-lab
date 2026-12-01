import { test, expect, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("qa-lab:state:v1");
    localStorage.removeItem("qa-lab:accessibility");
    sessionStorage.clear();
  });
});

async function openLessonWithSandbox(page: Page) {
  await page.goto("/formacao/7/m7-l1");
  await expect(page.getByRole("heading", { name: /JavaScript para QA: fundamentos da linguagem/i }).first()).toBeVisible();
  const stageButtons = page.locator("button", { hasText: /Aprender|Compreender|Recordar|Praticar|Aplicar|Demonstrar/ });
  const count = await stageButtons.count();
  for (let i = 0; i < count; i++) {
    await stageButtons.nth(i).click();
    if (await page.getByTestId("js-sandbox").first().isVisible().catch(() => false)) return;
  }
  // fallback: scroll through page
  await expect(page.getByTestId("js-sandbox").first()).toBeVisible({ timeout: 15000 });
}

async function runCode(page: Page, code: string) {
  const sandbox = page.getByTestId("js-sandbox").first();
  const editor = sandbox.getByTestId("js-sandbox-editor");
  await editor.fill(code);
  await sandbox.getByTestId("js-sandbox-run").click();
  await expect(sandbox.getByTestId("js-sandbox-result")).toBeVisible({ timeout: 15000 });
  return sandbox;
}

test("sandbox executa JS válido e captura console.log", async ({ page }) => {
  await openLessonWithSandbox(page);
  const sandbox = await runCode(page, "console.log('ola'); console.log(2+2);");
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText("ola");
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText("4");
});

test("sandbox retorna valor final explícito", async ({ page }) => {
  await openLessonWithSandbox(page);
  const sandbox = await runCode(page, "const a = 10; const b = 5; return a + b;");
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText("=> 15");
});

test("sandbox captura erro de sintaxe", async ({ page }) => {
  await openLessonWithSandbox(page);
  const sandbox = await runCode(page, "function {");
  await expect(sandbox.getByTestId("js-sandbox-error")).toBeVisible();
  await expect(sandbox.getByTestId("js-sandbox-error")).toContainText(/SyntaxError|Unexpected/i);
});

test("sandbox captura exceção em runtime", async ({ page }) => {
  await openLessonWithSandbox(page);
  const sandbox = await runCode(page, "throw new Error('falha intencional');");
  await expect(sandbox.getByTestId("js-sandbox-error")).toContainText("falha intencional");
});

test("sandbox interrompe loop infinito por timeout", async ({ page }) => {
  test.setTimeout(30000);
  await openLessonWithSandbox(page);
  const sandbox = page.getByTestId("js-sandbox").first();
  await sandbox.getByTestId("js-sandbox-editor").fill("while(true){}");
  await sandbox.getByTestId("js-sandbox-run").click();
  await expect(sandbox.getByTestId("js-sandbox-error")).toContainText(/limite|interrompida/i, { timeout: 15000 });
});

test("sandbox bloqueia APIs não permitidas", async ({ page }) => {
  await openLessonWithSandbox(page);
  const sandbox = await runCode(page, "try { await fetch('https://example.com'); } catch(e) { console.log(String(e.message || e)); }");
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText(/bloqueada/i);
});

test("sandbox isola execuções e lida com código vazio", async ({ page }) => {
  await openLessonWithSandbox(page);
  let sandbox = await runCode(page, "globalThis.__qa = 123; console.log(globalThis.__qa);");
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText("123");
  sandbox = await runCode(page, "console.log(globalThis.__qa);");
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText("undefined");
  sandbox = await runCode(page, "   \n  ");
  await expect(sandbox.getByTestId("js-sandbox-empty")).toBeVisible();
});

test("sandbox trunca saída grande", async ({ page }) => {
  await openLessonWithSandbox(page);
  const sandbox = await runCode(page, "for(let i=0;i<500;i++){ console.log('linha-'+i+'-'+ 'x'.repeat(100)); }");
  const logs = await sandbox.getByTestId("js-sandbox-logs").textContent();
  expect(logs?.length || 0).toBeLessThan(15000);
  await expect(sandbox.getByTestId("js-sandbox-logs")).toContainText(/truncad|limite/i);
});
