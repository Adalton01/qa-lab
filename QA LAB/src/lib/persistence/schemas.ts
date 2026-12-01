import { z } from "zod";

export const accessibilityPreferencesSchema = z.object({
  fontScaleIndex: z.number().int().min(0).max(3),
  highContrast: z.boolean(),
  theme: z.enum(["dark", "light"]),
});

export const attemptFeedbackSchema = z.object({
  summary: z.string(),
  correctPoints: z.array(z.string()),
  incorrectPoints: z.array(z.string()),
  missingPoints: z.array(z.string()),
  observations: z.array(z.string()).optional(),
  whyItMatters: z.string(),
  howToImprove: z.array(z.string()),
  reviewConcepts: z.array(z.string()),
  outcome: z.enum(["acerto", "parcial", "erro"]),
  dimensionNotes: z
    .object({
      conhecimento: z.string().optional(),
      pratica: z.string().optional(),
      comunicacao: z.string().optional(),
      autonomia: z.string().optional(),
    })
    .default({}),
  evaluatedAt: z.string(),
});

export const attemptRecordSchema = z.object({
  id: z.string(),
  activityId: z.string(),
  lessonId: z.string().optional(),
  labId: z.string().optional(),
  sprintId: z.string().optional(),
  interviewId: z.string().optional(),
  stageId: z.enum(["aprender", "compreender", "recordar", "praticar", "aplicar", "demonstrar"]).optional(),
  response: z.unknown(),
  submittedAt: z.string(),
  feedback: attemptFeedbackSchema.optional(),
  status: z.enum(["submitted", "reviewed", "needs_retry"]),
});

export const lessonProgressSchema = z.object({
  lessonId: z.string(),
  moduleId: z.number().int(),
  visitedStageIds: z.array(z.enum(["aprender", "compreender", "recordar", "praticar", "aplicar", "demonstrar"])),
  currentStageId: z.enum(["aprender", "compreender", "recordar", "praticar", "aplicar", "demonstrar"]),
  completedStageIds: z.array(z.enum(["aprender", "compreender", "recordar", "praticar", "aplicar", "demonstrar"])),
  attempts: z.array(attemptRecordSchema),
  studiedAt: z.string().optional(),
  lastActivityAt: z.string().optional(),
});

export const moduleProgressSchema = z.object({
  moduleId: z.number().int(),
  status: z.enum(["nao_iniciado", "em_andamento", "estudado", "em_revisao", "exercicio_realizado", "competencia_demonstrada"]),
  startedAt: z.string().optional(),
  lastActivityAt: z.string().optional(),
  studiedLessonIds: z.array(z.string()),
  demonstratedCompetencyIds: z.array(z.string()),
});

export const competencyProgressSchema = z.object({
  competencyId: z.string(),
  state: z.enum(["nao_iniciado", "conteudo_estudado", "conhecimento_recordado", "exercicio_realizado", "competencia_demonstrada", "competencia_aplicada"]),
  evidenceIds: z.array(z.string()),
  lastUpdatedAt: z.string().optional(),
  notes: z.string().optional(),
  dimensionScores: z
    .object({
      conhecimento: z.enum(["acerto", "parcial", "erro"]).optional(),
      pratica: z.enum(["acerto", "parcial", "erro"]).optional(),
      comunicacao: z.enum(["acerto", "parcial", "erro"]).optional(),
      autonomia: z.enum(["acerto", "parcial", "erro"]).optional(),
    })
    .optional(),
});

export const reviewItemSchema = z.object({
  id: z.string(),
  concept: z.string(),
  lessonId: z.string().optional(),
  moduleId: z.number().int().optional(),
  reason: z.string(),
  question: z.string(),
  lastAttemptId: z.string().optional(),
  nextReviewAt: z.string(),
  intervalDays: z.number().int(),
  history: z.array(
    z.object({ at: z.string(), outcome: z.enum(["acerto", "parcial", "erro"]), attemptId: z.string().optional() }),
  ),
  status: z.enum(["pendente", "concluida", "reagendada"]),
});

export const portfolioEvidenceSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  moduleId: z.number().int().optional(),
  lessonId: z.string().optional(),
  competencyIds: z.array(z.string()),
  labId: z.string().optional(),
  sprintId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  criteria: z.array(z.any()),
  resultSummary: z.string().optional(),
  format: z.enum(["markdown", "json", "csv", "text"]),
  content: z.string(),
  attemptId: z.string().optional(),
  validationStatus: z
    .enum([
      "respondida",
      "resposta_registrada",
      "avaliada_heuristica",
      "execucao_informada",
      "aguardando_revisao",
      "executada_validada",
      "executada_verificada",
    ])
    .optional(),
  artifact: z.string().optional(),
  competencyDemonstrated: z.string().optional(),
  problemContext: z.string().optional(),
  toolEnvironment: z.string().optional(),
  commandExecuted: z.string().optional(),
  executionResult: z.string().optional(),
  evidenceReference: z.string().optional(),
  validationMethod: z.string().optional(),
});

export const interviewSessionSchema = z.object({
  id: z.string(),
  kind: z.enum(["recrutador", "tecnica", "comportamental", "desafio", "lider_tecnico"]),
  questionId: z.string().optional(),
  prompt: z.string(),
  response: z.string().optional(),
  feedback: attemptFeedbackSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const userProgressStateSchema = z.object({
  schemaVersion: z.number().int(),
  student: z.object({ name: z.string().optional(), createdAt: z.string(), updatedAt: z.string() }),
  preferences: accessibilityPreferencesSchema,
  modules: z.record(z.string(), moduleProgressSchema),
  lessons: z.record(z.string(), lessonProgressSchema),
  competencies: z.record(z.string(), competencyProgressSchema),
  attempts: z.array(attemptRecordSchema),
  reviews: z.array(reviewItemSchema),
  portfolio: z.array(portfolioEvidenceSchema),
  interviews: z.array(interviewSessionSchema),
  lastActivity: z
    .object({ type: z.string(), refId: z.string(), at: z.string(), route: z.string(), label: z.string() })
    .optional(),
  exportMeta: z.object({ lastExportAt: z.string().optional() }).optional(),
});
