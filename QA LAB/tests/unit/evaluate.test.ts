import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTextResponse } from '../../src/lib/evaluation/evaluate';
import type { BaseActivity } from '../../src/types';

const base = (overrides: Partial<BaseActivity> = {}): BaseActivity => ({
  id: 'a1',
  stage: 'praticar',
  type: 'exercicio_guiado',
  title: 'Teste',
  prompt: 'Descreva o teste',
  rubric: [{ id: 'r1', title: 'Clareza', description: 'Clareza', dimension: 'conhecimento', indicators: [] }],
  requiresResponse: true,
  allowMultipleAttempts: true,
  ...overrides,
});

test('resposta vazia retorna erro e não aprova', () => {
  const fb = evaluateTextResponse(base(), '');
  assert.equal(fb.outcome, 'erro');
  assert.ok(fb.incorrectPoints.length > 0);
});

test('resposta superficial com palavras-chave não recebe acerto automático', () => {
  const fb = evaluateTextResponse(base({prompt:'Escreva um teste automatizado Playwright com getByRole e expect'}), 'playwright getByRole expect teste automatizado');
  assert.notEqual(fb.outcome, 'acerto');
});

test('resposta de código com estrutura adequada recebe feedback melhor', () => {
  const fb = evaluateTextResponse(base({prompt:'Escreva um teste Playwright para login inválido', stage:'aplicar'}), `const { test, expect } = require('@playwright/test');
test('login inválido', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill('a@a.com');
  await page.getByLabel('Senha').fill('errada');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText(/credenciais/i)).toBeVisible();
});
// Critério: validar mensagem de erro. Evidência: assertion visível. Risco: seletor frágil se usar CSS.`);
  assert.equal(fb.outcome, 'acerto');
  assert.ok(fb.correctPoints.length >= 2);
});

test('feedback de API menciona contrato/status quando faltam', () => {
  const fb = evaluateTextResponse(base({prompt:'Teste a API de login com casos positivos e negativos', title:'API login'}), 'Eu testaria o login para ver se funciona.');
  assert.ok(fb.missingPoints.join(' ').toLowerCase().includes('status') || fb.missingPoints.join(' ').toLowerCase().includes('http') || fb.missingPoints.join(' ').toLowerCase().includes('contrato'));
});

test('não afirma execução de código', () => {
  const fb = evaluateTextResponse(base({prompt:'Escreva um script k6', title:'k6'}), 'import http from "k6/http"; export default function(){ http.get("http://test"); }');
  const all = JSON.stringify(fb).toLowerCase();
  assert.ok(!all.includes('executei o código') && !all.includes('rodei o código'));
});
