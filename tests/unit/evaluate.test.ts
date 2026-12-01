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

test('atividade conceitual não exige código', () => {
  const fb = evaluateTextResponse(
    base({ prompt: 'Explique por que qualidade deve participar do refinamento e como comunicar riscos ao time.' }),
    'Participar do refinamento permite esclarecer critérios antes da implementação. Isso reduz retrabalho e eu explicaria os riscos ao time com exemplo e próximos passos.',
  );
  assert.ok(!fb.incorrectPoints.some((p) => /c[oó]digo|script|estrutura t[eé]cnica/i.test(p)));
  assert.ok(!fb.missingPoints.some((p) => /c[oó]digo|script|estrutura t[eé]cnica/i.test(p)));
});

test('atividade de evidência de competência não exige código', () => {
  const activity: BaseActivity = {
    ...base(),
    id: 'm0-l1-a-dem',
    stage: 'demonstrar',
    type: 'entregavel',
    title: 'Evidência de competência',
    prompt:
      'Descreva uma situação simulada em que você precisou defender uma decisão de qualidade com base em evidências. Indique o critério usado, a evidência e como comunicou ao time.',
  };
  const fb = evaluateTextResponse(
    activity,
    'Em uma situação simulada no checkout, defendi não liberar a combinação de cupom com pagamento em dinheiro até esclarecer o critério de aceite. Minha evidência foi o resultado dos casos testados e o registro da regra ambígua. Justifiquei a decisão porque o risco era duplicação de desconto e impacto financeiro; comuniquei ao time na daily, expliquei o impacto e propus validar o requisito antes da liberação.',
  );
  assert.ok(!fb.incorrectPoints.some((p) => /c[oó]digo|script|estrutura t[eé]cnica/i.test(p)));
  assert.ok(!fb.missingPoints.some((p) => /c[oó]digo|script|estrutura t[eé]cnica/i.test(p)));
  assert.equal(fb.outcome, 'acerto');
});

test('atividade Playwright continua exigindo código ou estrutura técnica', () => {
  const fb = evaluateTextResponse(
    base({ prompt: 'Implemente um teste Playwright que valide o login inválido e use getByRole.' }),
    'O teste deve verificar a mensagem de erro e considerar a qualidade da experiência.',
  );
  assert.ok(fb.incorrectPoints.some((p) => /c[oó]digo|estrutura t[eé]cnica/i.test(p)));
});

test('resposta incompleta conceitual identifica apenas pontos conceituais ausentes', () => {
  const fb = evaluateTextResponse(
    base({ prompt: 'Explique por que qualidade deve participar do refinamento e como comunicar riscos ao time.' }),
    'Qualidade é importante.',
  );
  assert.notEqual(fb.outcome, 'acerto');
  assert.ok(fb.missingPoints.length > 0);
  assert.ok(!fb.missingPoints.some((p) => /c[oó]digo|script|estrutura t[eé]cnica/i.test(p)));
  assert.ok(!fb.incorrectPoints.some((p) => /c[oó]digo|script|estrutura t[eé]cnica/i.test(p)));
});

test('resposta completa de evidência reconhece todos os critérios sem falso positivo', () => {
  const activity: BaseActivity = {
    ...base(),
    id: 'm0-l1-a-dem',
    stage: 'demonstrar',
    type: 'entregavel',
    title: 'Evidência de competência',
    prompt:
      'Descreva uma situação simulada em que você precisou defender uma decisão de qualidade com base em evidências. Indique o critério usado, a evidência e como comunicou ao time.',
  };
  const fb = evaluateTextResponse(
    activity,
    'Na situação do checkout, observei risco de acumular o desconto à vista com cupom VIP. Usei como critério o aceite de que descontos não podem ultrapassar o limite financeiro. A evidência foi o relatório dos casos testados e o resultado obtido. Justifiquei a decisão para o time por causa do impacto financeiro e trade-off de liberar ou corrigir antes do deploy. Comuniquei na reunião de refinamento, expliquei os dados e propus uma ação coerente: bloquear a promoção até esclarecer a regra.',
  );
  assert.equal(fb.outcome, 'acerto');
  assert.ok(fb.correctPoints.some((p) => /critério/i.test(p)));
  assert.ok(fb.correctPoints.some((p) => /evidência/i.test(p)));
  assert.ok(!fb.incorrectPoints.some((p) => /c[oó]digo|script|estrutura t[eé]cnica/i.test(p)));
});

test('guia de comunicação avalia status, impedimento, risco e próximos passos', () => {
  const activity: BaseActivity = {
    ...base(),
    id: 'm0-l2-a-dem',
    stage: 'demonstrar',
    type: 'entregavel',
    title: 'Evidência de competência',
    prompt:
      'Produza um pequeno guia de comunicação para daily/reunião: como você reportaria status, impedimento e risco de forma clara em 5 linhas.',
  };
  const fb = evaluateTextResponse(
    activity,
    '1. Status: concluímos os testes do carrinho e a preparação do relatório está quase pronta.\n2. Impedimento: falta o acesso ao ambiente de homologação.\n3. Risco: sem esse acesso, atrasos podem afetar o prazo da entrega.\n4. Próxima ação: solicitar acesso ao responsável e validar o ambiente hoje.\n5. Acompanhamento: manteremos o time informado na daily até a entrega ser concluída.',
  );
  assert.equal(fb.outcome, 'acerto');
  assert.ok(fb.correctPoints.some((p) => /status/i.test(p)));
  assert.ok(fb.correctPoints.some((p) => /impedimento/i.test(p)));
  assert.ok(fb.correctPoints.some((p) => /risco/i.test(p)));
  assert.ok(fb.correctPoints.some((p) => /próxima ação/i.test(p)));
  assert.ok(!fb.missingPoints.some((p) => /situação simulada|critério de qualidade|contrato http|api|defender uma decisão/i.test(p)));
});

test('resposta adequada ao guia não recebe cobrança de contrato HTTP/API', () => {
  const activity: BaseActivity = {
    ...base(),
    id: 'm0-l2-a-dem',
    stage: 'demonstrar',
    type: 'entregavel',
    title: 'Evidência de competência',
    prompt:
      'Produza um pequeno guia de comunicação para daily/reunião: como você reportaria status, impedimento e risco de forma clara em 5 linhas.',
  };
  const fb = evaluateTextResponse(
    activity,
    'Status: a automação foi executada e o carrinho está em validação.\nImp edimento: aguardamos a correção de um fluxo de cupom.\nRisco: atraso no pagamento pode impactar o prazo da sprint.\nPróxima ação: retestar após a correção e registrar evidência.\nAcompanhamento: o responsável informará o resultado na daily.',
  );
  assert.ok(!JSON.stringify(fb).toLowerCase().match(/contrato http|\/api\b|defender uma decis|situação simulada|critério usado/));
});

test('resposta incompleta do guia recebe apenas lacunas relacionadas ao guia', () => {
  const activity: BaseActivity = {
    ...base(),
    id: 'm0-l2-a-dem',
    stage: 'demonstrar',
    type: 'entregavel',
    title: 'Evidência de competência',
    prompt:
      'Produza um pequeno guia de comunicação para daily/reunião: como você reportaria status, impedimento e risco de forma clara em 5 linhas.',
  };
  const fb = evaluateTextResponse(activity, 'Status: testes concluídos.');
  assert.notEqual(fb.outcome, 'acerto');
  assert.ok(fb.missingPoints.length > 0);
  assert.ok(fb.missingPoints.join(' ').match(/impedimento|risco|próxima|cinco linhas/i));
  assert.ok(!fb.missingPoints.join(' ').match(/situação simulada|critério de qualidade|contrato http|api|defender uma decisão/i));
});

test('atividade de defesa de decisão continua exigindo cenário, critério, evidência e comunicação', () => {
  const activity: BaseActivity = {
    ...base(),
    id: 'm0-l1-a-dem',
    stage: 'demonstrar',
    type: 'entregavel',
    title: 'Evidência de competência',
    prompt:
      'Descreva uma situação simulada em que você precisou defender uma decisão de qualidade com base em evidências. Indique o critério usado, a evidência e como comunicou ao time.',
  };
  const fb = evaluateTextResponse(
    activity,
    'Na situação do checkout, observei um risco no cupom e defendi não liberar. Usei o critério de aceite registrado e a evidência do teste. Comuniquei ao time na daily e expliquei o impacto.',
  );
  assert.ok(fb.correctPoints.some((p) => /situação simulada/i.test(p)));
  assert.ok(fb.correctPoints.some((p) => /critério de qualidade/i.test(p)));
  assert.ok(fb.correctPoints.some((p) => /evidências que sustentam/i.test(p)));
  assert.ok(fb.correctPoints.some((p) => /comunicou a decisão/i.test(p)));
});

test('feedback corresponde ao enunciado da atividade avaliada', () => {
  const guide: BaseActivity = {
    ...base(),
    id: 'm0-l2-a-dem',
    stage: 'demonstrar',
    type: 'entregavel',
    title: 'Evidência de competência',
    prompt:
      'Produza um pequeno guia de comunicação para daily/reunião: como você reportaria status, impedimento e risco de forma clara em 5 linhas.',
  };
  const guideFeedback = evaluateTextResponse(guide, 'Status: em andamento.');
  const fullFeedback = JSON.stringify(guideFeedback).toLowerCase();
  assert.ok(!fullFeedback.includes('situação simulada'));
  assert.ok(!fullFeedback.includes('defender uma decisão'));
  assert.ok(!fullFeedback.includes('contrato http'));

  const automation: BaseActivity = {
    ...base(),
    id: 'm7-l1-a-apl',
    stage: 'aplicar',
    type: 'exercicio_guiado',
    title: 'Teste automatizado Playwright',
    prompt:
      'Implemente um teste Playwright que valide o login inválido e use getByRole.',
  };
  const automationFeedback = evaluateTextResponse(automation, 'O teste deve verificar a mensagem de erro.');
  assert.ok(automationFeedback.incorrectPoints.some((p) => /c[oó]digo|estrutura t[eé]cnica/i.test(p)));
});
