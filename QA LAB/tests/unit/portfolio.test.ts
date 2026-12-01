import test from "node:test";
import assert from "node:assert/strict";
import { recordDeliverable, recordExternalEvidence } from "../../src/lib/progress/actions";
import { portfolioEvidenceSchema } from "../../src/lib/persistence/schemas";
import { exportState, importState, migrateStateDetailed } from "../../src/lib/persistence/storage";
import type { UserProgressState } from "../../src/types";

const baseState: UserProgressState = {
  schemaVersion: 1,
  student: { createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
  preferences: { fontScaleIndex: 1, highContrast: false, theme: "dark" },
  modules: {},
  lessons: {},
  competencies: {},
  attempts: [],
  reviews: [],
  portfolio: [],
  interviews: [],
};

test("recordDeliverable não cria evidência de portfólio quando avaliação não é satisfatória", () => {
  const { next, feedback } = recordDeliverable(baseState, {
    title: "Lab teste",
    type: "Laboratório",
    prompt: "Descreva o teste",
    content: "ok",
    route: "/laboratorios",
  });
  assert.notEqual(feedback.outcome, "acerto");
  assert.equal(next.portfolio.length, 0);
  assert.equal(next.attempts.length, 1);
});

test("evidência satisfatória é marcada como avaliação heurística, não execução validada", () => {
  const { next, feedback } = recordDeliverable(baseState, {
    title: "Lab completo",
    type: "Laboratório",
    prompt: "Analise o checkout com risco, evidência e decisão",
    content: "Analisei o cenário do checkout do e-commerce, identifiquei risco de regressão no cupom com pagamento em dinheiro, listei evidências esperadas, critérios de aceitação verificáveis, impacto no negócio e recomendei bloquear release até corrigir e retestar. Incluí passos, dados, resultado esperado e comunicação ao time.",
    route: "/laboratorios",
  });
  assert.equal(feedback.outcome, "acerto");
  assert.equal(next.portfolio.length, 1);
  assert.equal(next.portfolio[0].validationStatus, "avaliada_heuristica");
  assert.match(next.portfolio[0].resultSummary || "", /avaliação heurística/i);
});

test("schema de portfólio aceita evidência antiga sem validationStatus", () => {
  const parsed = portfolioEvidenceSchema.parse({
    id: "ev-1",
    title: "Evidência antiga",
    type: "Entrega",
    competencyIds: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    criteria: [],
    format: "text",
    content: "conteúdo",
  });
  assert.equal(parsed.validationStatus, undefined);
});

test("recordExternalEvidence registra evidência informada sem validação automática", () => {
  const { next, error } = recordExternalEvidence(baseState, {
    title: "Execução k6 local",
    type: "Performance",
    artifact: "script.js + resumo",
    competencyDemonstrated: "Teste de performance",
    problemContext: "Validar checkout sob carga",
    toolEnvironment: "k6 local",
    commandExecuted: "k6 run script.js",
    executionResult: "p95 420ms, 0% erro",
    evidenceReference: "prints/k6-summary.png",
    validationMethod: "Comparação com thresholds definidos",
    validationStatus: "execucao_informada",
    route: "/portfolio",
  });
  assert.equal(error, undefined);
  assert.equal(next.portfolio.length, 1);
  assert.equal(next.portfolio[0].validationStatus, "execucao_informada");
  assert.match(next.portfolio[0].resultSummary || "", /não executada automaticamente/i);
});

test("recordExternalEvidence bloqueia verificada sem prova completa", () => {
  const { next, error } = recordExternalEvidence(baseState, {
    title: "Evidência incompleta",
    type: "Automação",
    artifact: "teste",
    competencyDemonstrated: "E2E",
    problemContext: "login",
    toolEnvironment: "Playwright",
    commandExecuted: "",
    executionResult: "passou",
    evidenceReference: "print.png",
    validationMethod: "comparei com esperado",
    validationStatus: "executada_verificada",
    route: "/portfolio",
  });
  assert.equal(next.portfolio.length, 0);
  assert.match(error || "", /comando, resultado, evidência/i);
});

test("exportState/importState preserva respostas e evidências", () => {
  const state: UserProgressState = {
    ...baseState,
    attempts: [
      {
        id: "attempt-1",
        activityId: "activity-1",
        lessonId: "m7-l1",
        stageId: "aplicar",
        response: { text: "resposta preservada" },
        submittedAt: "2026-01-01T00:00:00.000Z",
        status: "reviewed",
      },
    ],
    portfolio: [
      {
        id: "evidence-1",
        title: "Script Playwright",
        type: "Automação",
        competencyIds: ["e2e"],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        criteria: [],
        format: "text",
        content: "arquivo de teste",
        validationStatus: "execucao_informada",
        artifact: "tests/login.spec.ts",
        executionResult: "passou",
      },
    ],
  };

  const imported = importState(exportState(state));
  assert.equal(imported.ok, true);
  assert.equal((imported.state?.attempts[0].response as { text: string }).text, "resposta preservada");
  assert.equal(imported.state?.portfolio[0].artifact, "tests/login.spec.ts");
  assert.equal(imported.state?.portfolio[0].validationStatus, "execucao_informada");
});

test("importState rejeita JSON inválido sem substituir estado válido", () => {
  const imported = importState("{arquivo inválido");
  assert.equal(imported.ok, false);
  assert.equal(imported.state, undefined);
});

test("migração preserva registros válidos e informa registros inválidos", () => {
  const migration = migrateStateDetailed({
    schemaVersion: 1,
    student: { createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
    preferences: { fontScaleIndex: 2, highContrast: true, theme: "dark" },
    modules: {},
    lessons: {},
    competencies: {},
    attempts: [
      {
        id: "attempt-valid",
        activityId: "activity-valid",
        response: { text: "preservar" },
        submittedAt: "2026-01-01T00:00:00.000Z",
        status: "reviewed",
      },
      { id: "invalid", status: "unknown" },
    ],
    reviews: [],
    portfolio: [],
    interviews: [],
  });

  assert.ok(migration.ok);
  if (!migration.ok) return; // type guard
  assert.equal(migration.state.attempts.length, 1);
  assert.equal((migration.state.attempts[0].response as { text: string }).text, "preservar");
  assert.match(migration.warnings.join(" "), /tentativas inválidas/i);
});
