import test from "node:test";
import assert from "node:assert/strict";
import {
  clearState,
  createDefaultState,
  exportState,
  importState,
  loadState,
  saveState,
  STORAGE_KEY,
  migrateStateDetailed,
} from "../../src/lib/persistence/storage";
import type { UserProgressState } from "../../src/types";
import { submitActivityAttempt, visitStage } from "../../src/lib/progress/actions";
import { getLesson, getLessonsByModule, getModules } from "../../src/content/curriculum";

// localStorage mock (Node não tem localStorage nativo).
class LocalStorageMock {
  private store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
}

function installLocalStorage(): void {
  const mock = new LocalStorageMock();
  (globalThis as unknown as { window: unknown; localStorage: unknown }).window =
    { localStorage: mock };
  (globalThis as unknown as { localStorage: unknown }).localStorage = mock;
}

function uninstallLocalStorage(): void {
  delete (globalThis as unknown as { window?: unknown }).window;
  delete (globalThis as unknown as { localStorage?: unknown }).localStorage;
}

const baseState: UserProgressState = {
  ...createDefaultState("2026-01-01T00:00:00.000Z"),
  lessons: {
    "m0-l1": {
      lessonId: "m0-l1",
      moduleId: 0,
      visitedStageIds: ["aprender", "compreender"],
      currentStageId: "compreender",
      completedStageIds: ["aprender"],
      attempts: [
        {
          id: "attempt-1",
          activityId: "m0-l1-a-comp",
          lessonId: "m0-l1",
          stageId: "compreender",
          response: { text: "minha resposta preservada" },
          submittedAt: "2026-01-02T00:00:00.000Z",
          status: "reviewed",
        },
      ],
    },
  },
  portfolio: [
    {
      id: "evidence-1",
      title: "Bug report checkout",
      type: "Entrega de aplicação",
      moduleId: 0,
      lessonId: "m0-l1",
      competencyIds: ["m0-c1"],
      createdAt: "2026-01-02T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
      criteria: [],
      format: "text",
      content: "Evidência do portfólio preservada",
      attemptId: "attempt-1",
      validationStatus: "avaliada_heuristica",
    },
  ],
};

test("saveState/loadState: recuperação de progresso ida e volta", () => {
  installLocalStorage();
  try {
    const res = saveState(baseState);
    assert.equal(res.ok, true);
    const loaded = loadState();
    assert.equal(loaded.lessons["m0-l1"].currentStageId, "compreender");
    assert.equal(loaded.lessons["m0-l1"].attempts[0].id, "attempt-1");
    assert.equal(loaded.portfolio[0].title, "Bug report checkout");
  } finally {
    uninstallLocalStorage();
  }
});

test("visitStage: navegação próxima/anterior persiste a etapa atual da aula", () => {
  const lesson = getLesson(0, "m0-l2");
  assert.ok(lesson);
  const initial = createDefaultState("2026-01-01T00:00:00.000Z");
  const compreender = visitStage(
    initial,
    lesson,
    "compreender",
    "/formacao/0/m0-l2",
  );
  assert.equal(compreender.lessons["m0-l2"].currentStageId, "compreender");
  assert.ok(compreender.lessons["m0-l2"].visitedStageIds.includes("compreender"));

  const voltar = visitStage(
    compreender,
    lesson,
    "aprender",
    "/formacao/0/m0-l2",
  );
  assert.equal(voltar.lessons["m0-l2"].currentStageId, "aprender");
  assert.ok(voltar.lessons["m0-l2"].visitedStageIds.includes("compreender"));
});

test("todas as etapas Aprender são teóricas e não possuem atividades", () => {
  for (const mod of getModules()) {
    for (const lesson of getLessonsByModule(mod.id)) {
      assert.deepEqual(
        lesson.stages.aprender.activities,
        [],
        `${lesson.id} Aprender não deve ter atividade`,
      );
      for (const stageId of [
        "compreender",
        "recordar",
        "praticar",
        "aplicar",
        "demonstrar",
      ] as const) {
        assert.ok(
          lesson.stages[stageId].activities.length > 0,
          `${lesson.id} ${stageId} deve manter sua atividade pedagógica`,
        );
      }
    }
  }
});

test("M3.L1 Aprender não cria progresso concluído ao ser visitada", () => {
  const lesson = getLesson(3, "m3-l1");
  assert.ok(lesson);
  assert.deepEqual(lesson.stages.aprender.activities, []);
  const visited = visitStage(
    createDefaultState("2026-01-01T00:00:00.000Z"),
    lesson,
    "aprender",
    "/formacao/3/m3-l1",
  );
  assert.deepEqual(visited.lessons["m3-l1"].completedStageIds, []);
  assert.ok(visited.lessons["m3-l1"].visitedStageIds.includes("aprender"));
});

test("tentativa parcial ou erro não marca a etapa como concluída", () => {
  const lesson = getLesson(0, "m0-l1");
  assert.ok(lesson);
  const activity = lesson.stages.recordar.activities[0];
  const initial = createDefaultState("2026-01-01T00:00:00.000Z");
  const afterError = submitActivityAttempt(
    initial,
    lesson,
    "recordar",
    activity,
    "ok",
    "/formacao/0/m0-l1",
  );
  assert.ok(!afterError.lessons["m0-l1"].completedStageIds.includes("recordar"));
});

test("tentativa acertada marca a etapa como concluída", () => {
  const lesson = getLesson(0, "m0-l1");
  assert.ok(lesson);
  const activity = lesson.stages.compreender.activities[0];
  const initial = createDefaultState("2026-01-01T00:00:00.000Z");
  const afterSuccess = submitActivityAttempt(
    initial,
    lesson,
    "compreender",
    activity,
    "Testar é verificar o comportamento construído; atuar com qualidade é prevenir problemas desde o refinamento. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra no refinamento e registra critérios de aceite verificáveis.",
    "/formacao/0/m0-l1",
  );
  assert.ok(afterSuccess.lessons["m0-l1"].completedStageIds.includes("compreender"));
});

test("loadState: sem dados salvos retorna estado inicial sem inventar progresso", () => {
  installLocalStorage();
  try {
    const loaded = loadState();
    assert.deepEqual(loaded.attempts, []);
    assert.deepEqual(loaded.portfolio, []);
    assert.deepEqual(Object.keys(loaded.lessons), []);
  } finally {
    uninstallLocalStorage();
  }
});

test("loadState: JSON corrompido no storage não crasha e retorna estado inicial", () => {
  installLocalStorage();
  try {
    (
      globalThis as unknown as { localStorage: LocalStorageMock }
    ).localStorage.setItem(STORAGE_KEY, "{quebrado");
    const loaded = loadState();
    assert.deepEqual(loaded.attempts, []);
    assert.deepEqual(loaded.portfolio, []);
  } finally {
    uninstallLocalStorage();
  }
});

test("exportState/importState: preserva respostas e evidências do portfólio", () => {
  const exported = exportState(baseState);
  const imported = importState(exported);
  assert.equal(imported.ok, true);
  assert.equal(imported.warnings?.length ?? 0, 0);
  const state = imported.state!;
  assert.equal(
    (state.lessons["m0-l1"].attempts[0].response as { text: string }).text,
    "minha resposta preservada",
  );
  assert.equal(state.portfolio[0].content, "Evidência do portfólio preservada");
  assert.equal(state.portfolio[0].validationStatus, "avaliada_heuristica");
});

test("importState: arquivo inválido (não-JSON) é rejeitado sem substituir estado", () => {
  const imported = importState("isto não é json");
  assert.equal(imported.ok, false);
  assert.equal(imported.state, undefined);
});

test("importState: JSON que não é um objeto de estado é rejeitado", () => {
  assert.equal(importState("[]").ok, false);
  assert.equal(importState("null").ok, false);
  assert.equal(importState('"texto"').ok, false);
});

test("importState: objeto sem nenhum campo reconhecido é rejeitado (sem perda silenciosa)", () => {
  // O backup só tem lixo; importar substituiria o estado atual por um vazio — deve falhar.
  const imported = importState(JSON.stringify({ foo: "bar", random: 123 }));
  assert.equal(imported.ok, false);
  assert.equal(imported.state, undefined);
  assert.match(imported.error || "", /backup do QA LAB/i);
});

test("migração: backup com registros inválidos preserva os válidos e avisa", () => {
  const doc = {
    ...baseState,
    attempts: [
      {
        id: "ok-1",
        activityId: "a",
        response: { text: "válido" },
        submittedAt: "2026-01-01T00:00:00.000Z",
        status: "reviewed",
      },
      { id: "bad-1", activityId: 42 }, // inválido
    ],
  };
  const result = migrateStateDetailed(doc);
  assert.ok(result.ok);
  if (!result.ok) return; // type guard
  assert.equal(result.state.attempts.length, 1);
  assert.equal(result.state.attempts[0].id, "ok-1");
  assert.match(result.warnings.join(" "), /tentativas inválidas/i);
});

test("migração: tentativas inválidas são descartadas com aviso explícito (perda informada, não silenciosa)", () => {
  const result = migrateStateDetailed({
    schemaVersion: 1,
    student: { createdAt: "x", updatedAt: "x" },
    preferences: { fontScaleIndex: 1, highContrast: false, theme: "dark" },
    modules: {},
    lessons: {},
    competencies: {},
    attempts: [{ id: "inválido sem campos" }],
    reviews: [],
    portfolio: [],
    interviews: [],
  });
  assert.ok(result.ok);
  if (!result.ok) return; // type guard
  assert.equal(result.state.attempts.length, 0);
  assert.match(result.warnings.join(" "), /tentativas inválidas/i);
});

test("compatibilidade: backup sem exportMeta/lastActivity importado com sucesso", () => {
  const minimal = {
    schemaVersion: 1,
    student: {
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    preferences: { fontScaleIndex: 1, highContrast: false, theme: "dark" },
    modules: {},
    lessons: {},
    competencies: {},
    attempts: [],
    reviews: [],
    portfolio: [],
    interviews: [],
  };
  const imported = importState(JSON.stringify(minimal));
  assert.equal(imported.ok, true);
});

test("compatibilidade: preferências antigas inválidas são restauradas aos padrões com aviso", () => {
  const doc = {
    ...JSON.parse(JSON.stringify(baseState)),
    preferences: { fontScaleIndex: 99, highContrast: "sim", theme: "roxo" },
  };
  const result = migrateStateDetailed(doc);
  assert.ok(result.ok);
  if (!result.ok) return; // type guard
  assert.deepEqual(result.state.preferences, {
    fontScaleIndex: 1,
    highContrast: false,
    theme: "dark",
  });
  assert.match(result.warnings.join(" "), /preferências/i);
});

test("clearState remove os dados salvos", () => {
  installLocalStorage();
  try {
    saveState(baseState);
    clearState();
    assert.equal(
      (
        globalThis as unknown as { localStorage: LocalStorageMock }
      ).localStorage.getItem(STORAGE_KEY),
      null,
    );
  } finally {
    uninstallLocalStorage();
  }
});
