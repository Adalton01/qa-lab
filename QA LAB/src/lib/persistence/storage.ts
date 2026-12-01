import {
  accessibilityPreferencesSchema,
  attemptRecordSchema,
  competencyProgressSchema,
  interviewSessionSchema,
  lessonProgressSchema,
  moduleProgressSchema,
  portfolioEvidenceSchema,
  reviewItemSchema,
  userProgressStateSchema,
} from "./schemas";
import type { UserProgressState } from "@/types";

export const STORAGE_KEY = "qa-lab:state:v1";
export const SCHEMA_VERSION = 1;

const DEFAULT_TIMESTAMP = "1970-01-01T00:00:00.000Z";

export function createDefaultState(now = DEFAULT_TIMESTAMP): UserProgressState {
  return {
    schemaVersion: SCHEMA_VERSION,
    student: { createdAt: now, updatedAt: now },
    preferences: { fontScaleIndex: 1, highContrast: false, theme: "dark" },
    modules: {},
    lessons: {},
    competencies: {},
    attempts: [],
    reviews: [],
    portfolio: [],
    interviews: [],
  };
}

export function migrateState(input: unknown): UserProgressState {
  const result = migrateStateDetailed(input);
  if (result.ok) return result.state;
  return createDefaultState();
}

export type MigrationResult =
  | { ok: true; state: UserProgressState; warnings: string[] }
  | { ok: false; error: string };

export function migrateStateDetailed(input: unknown): MigrationResult {
  const now = new Date().toISOString();
  const warnings: string[] = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    warnings.push("Arquivo não contém um objeto de estado do QA LAB.");
    return { ok: true, state: createDefaultState(now), warnings };
  }

  const obj = input as Record<string, unknown>;
  // Guarda contra importação de JSON estranho (objeto válido, mas sem nenhum campo
  // reconhecido do QA LAB): importar substituiria o estado atual por um vazio.
  const knownKeys = [
    "schemaVersion", "student", "preferences", "modules", "lessons",
    "competencies", "attempts", "reviews", "portfolio", "interviews",
    "lastActivity", "exportMeta",
  ];
  const hasKnownKey = knownKeys.some((k) => k in obj);
  if (!hasKnownKey) {
    return {
      ok: false,
      error: "Arquivo não reconhecido como backup do QA LAB (nenhum campo do estado encontrado).",
    };
  }
  const candidate: Record<string, unknown> = {
    schemaVersion: SCHEMA_VERSION,
    student:
      obj.student && typeof obj.student === "object"
        ? obj.student
        : { createdAt: now, updatedAt: now },
    preferences:
      obj.preferences && typeof obj.preferences === "object"
        ? obj.preferences
        : { fontScaleIndex: 1, highContrast: false, theme: "dark" },
    modules: obj.modules && typeof obj.modules === "object" && !Array.isArray(obj.modules) ? obj.modules : {},
    lessons: obj.lessons && typeof obj.lessons === "object" && !Array.isArray(obj.lessons) ? obj.lessons : {},
    competencies:
      obj.competencies && typeof obj.competencies === "object" && !Array.isArray(obj.competencies)
        ? obj.competencies
        : {},
    attempts: Array.isArray(obj.attempts) ? obj.attempts : [],
    reviews: Array.isArray(obj.reviews) ? obj.reviews : [],
    portfolio: Array.isArray(obj.portfolio) ? obj.portfolio : [],
    interviews: Array.isArray(obj.interviews) ? obj.interviews : [],
    lastActivity: obj.lastActivity,
    exportMeta: obj.exportMeta,
  };

  if (!Array.isArray(obj.attempts) && obj.attempts !== undefined) warnings.push("A lista de tentativas tinha formato inválido.");
  if (!Array.isArray(obj.reviews) && obj.reviews !== undefined) warnings.push("A lista de revisões tinha formato inválido.");
  if (!Array.isArray(obj.portfolio) && obj.portfolio !== undefined) warnings.push("A lista do portfólio tinha formato inválido.");
  if (!Array.isArray(obj.interviews) && obj.interviews !== undefined) warnings.push("A lista de entrevistas tinha formato inválido.");

  const parsed = userProgressStateSchema.safeParse(candidate);
  if (parsed.success) return { ok: true, state: parsed.data as UserProgressState, warnings };

  // Preserve valid top-level records even if one malformed record invalidates the whole container.
  const attemptsBefore = (candidate.attempts as unknown[]).length;
  const reviewsBefore = (candidate.reviews as unknown[]).length;
  const portfolioBefore = (candidate.portfolio as unknown[]).length;
  const interviewsBefore = (candidate.interviews as unknown[]).length;

  candidate.attempts = (candidate.attempts as unknown[]).filter(
    (item) => attemptRecordSchema.safeParse(item).success,
  );
  candidate.reviews = (candidate.reviews as unknown[]).filter(
    (item) => reviewItemSchema.safeParse(item).success,
  );
  candidate.portfolio = (candidate.portfolio as unknown[]).filter(
    (item) => portfolioEvidenceSchema.safeParse(item).success,
  );
  candidate.interviews = (candidate.interviews as unknown[]).filter(
    (item) => interviewSessionSchema.safeParse(item).success,
  );

  const validRecordMap = (
    value: unknown,
    validate: (item: unknown) => boolean,
  ): Record<string, unknown> => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).filter(([, item]) => validate(item)),
    );
  };
  candidate.modules = validRecordMap(candidate.modules, (item) => moduleProgressSchema.safeParse(item).success);
  candidate.lessons = validRecordMap(candidate.lessons, (item) => lessonProgressSchema.safeParse(item).success);
  candidate.competencies = validRecordMap(
    candidate.competencies,
    (item) => competencyProgressSchema.safeParse(item).success,
  );

  const preferencesResult = accessibilityPreferencesSchema.safeParse(candidate.preferences);
  if (!preferencesResult.success) {
    candidate.preferences = { fontScaleIndex: 1, highContrast: false, theme: "dark" };
    warnings.push("Preferências de acessibilidade inválidas foram restauradas para os padrões.");
  } else {
    candidate.preferences = preferencesResult.data;
  }

  if (candidate.student && typeof candidate.student === "object") {
    const student = candidate.student as Record<string, unknown>;
    candidate.student = {
      name: typeof student.name === "string" ? student.name : undefined,
      createdAt: typeof student.createdAt === "string" ? student.createdAt : now,
      updatedAt: typeof student.updatedAt === "string" ? student.updatedAt : now,
    };
  }

  const repaired = userProgressStateSchema.safeParse(candidate);
  if (repaired.success) {
    if ((candidate.attempts as unknown[]).length !== attemptsBefore) warnings.push("Algumas tentativas inválidas foram descartadas.");
    if ((candidate.reviews as unknown[]).length !== reviewsBefore) warnings.push("Algumas revisões inválidas foram descartadas.");
    if ((candidate.portfolio as unknown[]).length !== portfolioBefore) warnings.push("Algumas evidências inválidas foram descartadas.");
    if ((candidate.interviews as unknown[]).length !== interviewsBefore) warnings.push("Algumas entrevistas inválidas foram descartadas.");
    return { ok: true, state: repaired.data as UserProgressState, warnings };
  }

  warnings.push("Dados inválidos impediam a leitura segura do backup; o estado seguro foi preservado.");
  const hadAnyData =
    attemptsBefore > 0 || reviewsBefore > 0 || portfolioBefore > 0 || interviewsBefore > 0;
  if (hadAnyData) {
    warnings.push(
      "AVISO: nenhum dado do backup pôde ser recuperado; o estado importado ficou vazio. Confira se este é o arquivo correto antes de substituir um backup válido.",
    );
  }
  return { ok: true, state: createDefaultState(now), warnings };
}

export function loadState(): UserProgressState {
  if (typeof window === "undefined") return createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState(new Date().toISOString());
    return migrateState(JSON.parse(raw));
  } catch {
    return createDefaultState(new Date().toISOString());
  }
}

export function saveState(state: UserProgressState): { ok: boolean; error?: string } {
  if (typeof window === "undefined") return { ok: false, error: "no_window" };
  try {
    const next: UserProgressState = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
      student: { ...state.student, updatedAt: new Date().toISOString() },
    };
    const parsed = userProgressStateSchema.safeParse(next);
    if (!parsed.success) {
      return { ok: false, error: "validation_failed" };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "save_failed" };
  }
}

export function exportState(state: UserProgressState): string {
  return JSON.stringify(state, null, 2);
}

export function importState(raw: string): {
  ok: boolean;
  state?: UserProgressState;
  error?: string;
  warnings?: string[];
} {
  try {
    const json = JSON.parse(raw);
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return { ok: false, error: "invalid_state" };
    }
    const migrated = migrateStateDetailed(json);
    if (!migrated.ok) {
      return { ok: false, error: migrated.error || "invalid_state" };
    }
    const parsed = userProgressStateSchema.safeParse(migrated.state);
    if (!parsed.success) return { ok: false, error: "invalid_state" };
    return {
      ok: true,
      state: parsed.data as UserProgressState,
      warnings: migrated.warnings,
    };
  } catch {
    return { ok: false, error: "invalid_json" };
  }
}

export function clearState(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
