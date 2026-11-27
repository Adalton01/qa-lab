import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('qa-lab:test-initialized')) {
      localStorage.removeItem('qa-lab:state:v1');
      localStorage.removeItem('qa-lab:accessibility');
      sessionStorage.setItem('qa-lab:test-initialized', 'true');
    }
  });
});

test('dashboard carrega e exibe navegação principal', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: /bem-vindo|dashboard|qa lab/i }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /minha formação/i }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /laboratórios/i }).first()).toBeVisible();
});

test('M7.L1 carrega sequência JS e mostra etapas pedagógicas', async ({ page }) => {
  await page.goto('/formacao/7/m7-l1');
  await expect(page.getByRole('heading', { name: /JavaScript para QA: fundamentos da linguagem/i }).first()).toBeVisible();
  for (const etapa of ['Aprender', 'Compreender', 'Recordar', 'Praticar', 'Aplicar', 'Demonstrar']) {
    await expect(page.getByRole('button', { name: new RegExp(etapa, 'i') }).first()).toBeVisible();
  }
  await expect(page.getByText(/JavaScript do zero para QA/i).first()).toBeVisible();
});

test('responder atividade gera feedback e persiste após reload', async ({ page }) => {
  const openCompreender = async () => {
    const heading = page.getByRole('heading', { name: 'Compreender', exact: true });
    for (let i = 0; i < 5; i += 1) {
      await page.getByRole('button', { name: /^Compreender/ }).first().click();
      if (await heading.isVisible().catch(() => false)) return;
      await page.waitForTimeout(1000);
    }
    await expect(heading).toBeVisible({ timeout: 15000 });
  };

  await page.goto('/formacao/0/m0-l1');
  await expect(page.getByRole('heading', { name: /Papel do QA e postura profissional/i }).first()).toBeVisible();
  await openCompreender();
  const textarea = page.locator('textarea').first();
  await expect(textarea).toBeVisible({ timeout: 15000 });
  await textarea.fill('Testar é executar verificações para detectar defeitos. Atuar com qualidade é prevenir problemas, participar do refinamento, esclarecer critérios de aceite, comunicar riscos com evidências e apoiar decisões no e-commerce fictício, como validar a regra de desconto em dinheiro antes da implementação.');
  await page.getByRole('button', { name: /Enviar resposta|Enviar/i }).first().click();
  await expect(page.getByText(/Feedback|Boa resposta|Resposta parcial|Resposta insuficiente/i).first()).toBeVisible({ timeout: 15000 });
  await page.reload();
  await expect(page.getByRole('heading', { name: /Papel do QA e postura profissional/i }).first()).toBeVisible({ timeout: 15000 });
  await openCompreender();
  await expect(page.getByText(/Feedback|Boa resposta|Resposta parcial|Resposta insuficiente|Tentativas/i).first()).toBeVisible({ timeout: 15000 });
});

test('glossário, laboratórios e configurações carregam', async ({ page }) => {
  await page.goto('/glossario');
  await expect(page.getByRole('heading', { name: /Termos técnicos de QA em contexto/i }).first()).toBeVisible();
  await page.goto('/laboratorios');
  await expect(page.getByText(/Automação de API com JavaScript/i).first()).toBeVisible();
  await expect(page.getByText(/Automação E2E com Playwright/i).first()).toBeVisible();
  await page.goto('/configuracoes');
  await expect(page.getByRole('heading', { name: /Preferências e dados da plataforma/i }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Exportar backup/i }).first()).toBeVisible();
});
