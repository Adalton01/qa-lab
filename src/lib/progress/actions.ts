import type { AttemptFeedback, AttemptRecord, LessonProgress, LessonStageId, ModuleProgress, ModuleStatus, PortfolioEvidence, UserProgressState, ReviewItem } from "@/types";
import { evaluateTextResponse } from "@/lib/evaluation/evaluate";
import type { BaseActivity, Lesson } from "@/types";

export function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

function nowIso() {
  return new Date().toISOString();
}

export function getLessonProgress(state: UserProgressState, lesson: Lesson): LessonProgress {
  return (
    state.lessons[lesson.id] || {
      lessonId: lesson.id,
      moduleId: lesson.moduleId,
      visitedStageIds: ["aprender"],
      currentStageId: "aprender",
      completedStageIds: [],
      attempts: [],
    }
  );
}

export function computeModuleStatus(state: UserProgressState, moduleId: number, lessonIds: string[]): ModuleStatus {
  const lessons = lessonIds.map((id) => state.lessons[id]).filter(Boolean) as LessonProgress[];
  if (!lessons.length) return "nao_iniciado";
  const anyActivity = lessons.some((l) => l.attempts.length > 0 || l.visitedStageIds.length > 1);
  const allStagesVisited = lessons.every((l) => l.completedStageIds.length >= 6 || l.visitedStageIds.includes("demonstrar"));
  const hasExercise = lessons.some((l) => l.attempts.some((a) => a.stageId === "praticar" || a.stageId === "aplicar" || a.stageId === "demonstrar"));
  const hasDemo = lessons.some((l) => l.attempts.some((a) => a.stageId === "demonstrar" && a.feedback && a.feedback.outcome !== "erro"));
  const hasPendingReview = state.reviews.some((r) => r.moduleId === moduleId && r.status === "pendente");
  if (hasDemo) return "competencia_demonstrada";
  if (hasPendingReview) return "em_revisao";
  if (hasExercise) return "exercicio_realizado";
  if (allStagesVisited) return "estudado";
  if (anyActivity) return "em_andamento";
  return "nao_iniciado";
}

export function upsertModuleProgress(state: UserProgressState, moduleId: number, lessonIds: string[]): Record<string, ModuleProgress> {
  const prev = state.modules[String(moduleId)];
  const status = computeModuleStatus(state, moduleId, lessonIds);
  const studiedLessonIds = lessonIds.filter((id) => (state.lessons[id]?.visitedStageIds.length ?? 0) > 0);
  const next: ModuleProgress = {
    moduleId,
    status,
    startedAt: prev?.startedAt || (status !== "nao_iniciado" ? nowIso() : undefined),
    lastActivityAt: nowIso(),
    studiedLessonIds,
    demonstratedCompetencyIds: prev?.demonstratedCompetencyIds || [],
  };
  return { ...state.modules, [String(moduleId)]: next };
}

export function visitStage(state: UserProgressState, lesson: Lesson, stageId: LessonStageId, route: string): UserProgressState {
  const lp = getLessonProgress(state, lesson);
  const visited = Array.from(new Set([...lp.visitedStageIds, stageId]));
  const nextLesson: LessonProgress = {
    ...lp,
    visitedStageIds: visited,
    currentStageId: stageId,
    studiedAt: lp.studiedAt || (stageId === "aprender" ? nowIso() : undefined),
    lastActivityAt: nowIso(),
  };
  const lessons = { ...state.lessons, [lesson.id]: nextLesson };
  const nextState: UserProgressState = {
    ...state,
    lessons,
    lastActivity: { type: "lesson_stage", refId: `${lesson.id}:${stageId}`, at: nowIso(), route, label: `${lesson.code} — ${lesson.title}` },
  };
  const lessonIds = Object.values(nextState.lessons).filter((l) => l.moduleId === lesson.moduleId).map((l) => l.lessonId);
  // ensure module lessons ids coverage minimally
  if (!lessonIds.includes(lesson.id)) lessonIds.push(lesson.id);
  return { ...nextState, modules: upsertModuleProgress(nextState, lesson.moduleId, lessonIds) };
}

export function submitActivityAttempt(
  state: UserProgressState,
  lesson: Lesson,
  stageId: LessonStageId,
  activity: BaseActivity,
  responseText: string,
  route: string,
): UserProgressState {
  const feedback = evaluateTextResponse(activity, responseText);
  const attempt: AttemptRecord = {
    id: uid("attempt"),
    activityId: activity.id,
    lessonId: lesson.id,
    stageId,
    response: { text: responseText },
    submittedAt: nowIso(),
    feedback,
    status: feedback.outcome === "erro" ? "needs_retry" : "reviewed",
  };
  const lp = getLessonProgress(state, lesson);
  const attempts = [...lp.attempts, attempt];
  const completedStageIds =
    feedback.outcome === "acerto"
      ? lp.completedStageIds.includes(stageId)
        ? lp.completedStageIds
        : [...lp.completedStageIds, stageId]
      : lp.completedStageIds;
  const nextLesson: LessonProgress = {
    ...lp,
    attempts,
    completedStageIds,
    currentStageId: stageId,
    lastActivityAt: nowIso(),
  };

  const reviews = [...state.reviews];
  if (feedback.outcome !== "acerto") {
    const intervalDays = feedback.outcome === "erro" ? 1 : 3;
    const nextReviewAt = new Date(Date.now() + intervalDays * 86400000).toISOString();
    const review: ReviewItem = {
      id: uid("review"),
      concept: feedback.reviewConcepts[0] || activity.title,
      lessonId: lesson.id,
      moduleId: lesson.moduleId,
      reason: `Revisar após resultado ${feedback.outcome} na atividade "${activity.title}".`,
      question: `Explique com suas palavras: ${activity.title}. O que você ajustaria com base no feedback recebido?`,
      lastAttemptId: attempt.id,
      nextReviewAt,
      intervalDays,
      history: [{ at: nowIso(), outcome: feedback.outcome, attemptId: attempt.id }],
      status: "pendente",
    };
    reviews.unshift(review);
  }

  const lessons = { ...state.lessons, [lesson.id]: nextLesson };
  let portfolio = state.portfolio;
  if ((stageId === "aplicar" || stageId === "demonstrar") && feedback.outcome === "acerto") {
    const evidence: PortfolioEvidence = {
      id: uid("evidence"),
      title: `${lesson.code} — ${activity.title}`,
      type: stageId === "demonstrar" ? "Evidência de competência" : "Entrega de aplicação",
      moduleId: lesson.moduleId,
      lessonId: lesson.id,
      competencyIds: lesson.competencies,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      criteria: activity.rubric,
      resultSummary: `${feedback.summary} (Evidência registrada com avaliação heurística de resposta; não substitui execução/validação externa quando o exercício exigir ferramenta fora do QA LAB.)`,
      format: "text",
      content: responseText,
      attemptId: attempt.id,
      validationStatus: "avaliada_heuristica",
    };
    portfolio = [evidence, ...state.portfolio];
  }

  let nextState: UserProgressState = {
    ...state,
    lessons,
    attempts: [...state.attempts, attempt],
    reviews,
    portfolio,
    lastActivity: { type: "lesson_attempt", refId: attempt.id, at: nowIso(), route, label: `${lesson.code} — ${activity.title}` },
  };
  const lessonIds = Object.values(nextState.lessons).filter((l) => l.moduleId === lesson.moduleId).map((l) => l.lessonId);
  if (!lessonIds.includes(lesson.id)) lessonIds.push(lesson.id);
  nextState = { ...nextState, modules: upsertModuleProgress(nextState, lesson.moduleId, lessonIds) };
  return nextState;
}

export function completeReview(state: UserProgressState, reviewId: string, responseText: string): UserProgressState {
  const review = state.reviews.find((r) => r.id === reviewId);
  if (!review) return state;
  const pseudoActivity: BaseActivity = {
    id: `review-${review.id}`,
    stage: "recordar",
    type: "aberta",
    title: review.concept,
    prompt: review.question,
    rubric: [
      {
        id: "rev-r1",
        title: "Recuperação do conceito",
        description: "Consegue explicar o conceito com clareza e aplicação.",
        dimension: "conhecimento",
        indicators: ["Claro", "Parcial", "Insuficiente"],
      },
    ],
    requiresResponse: true,
    allowMultipleAttempts: true,
  };
  const feedback: AttemptFeedback = evaluateTextResponse(pseudoActivity, responseText);
  const nextInterval =
    feedback.outcome === "acerto"
      ? Math.min(30, Math.max(3, review.intervalDays * 2))
      : feedback.outcome === "parcial"
        ? Math.max(1, review.intervalDays)
        : 1;
  const nextReviewAt = new Date(Date.now() + nextInterval * 86400000).toISOString();
  const attempt: AttemptRecord = {
    id: uid("attempt"),
    activityId: pseudoActivity.id,
    lessonId: review.lessonId,
    stageId: "recordar",
    response: { text: responseText, reviewId },
    submittedAt: nowIso(),
    feedback,
    status: "reviewed",
  };
  const updated: ReviewItem = {
    ...review,
    lastAttemptId: attempt.id,
    nextReviewAt,
    intervalDays: nextInterval,
    history: [...review.history, { at: nowIso(), outcome: feedback.outcome, attemptId: attempt.id }],
    status: feedback.outcome === "acerto" ? "concluida" : "reagendada",
  };
  return {
    ...state,
    attempts: [...state.attempts, attempt],
    reviews: state.reviews.map((r) => (r.id === reviewId ? updated : r)),
    lastActivity: {
      type: "review",
      refId: reviewId,
      at: nowIso(),
      route: "/revisoes",
      label: `Revisão: ${review.concept}`,
    },
  };
}

export function recordDeliverable(
  state: UserProgressState,
  params: {
    title: string;
    type: string;
    prompt: string;
    content: string;
    moduleId?: number;
    lessonId?: string;
    labId?: string;
    sprintId?: string;
    interviewId?: string;
    route: string;
    competencyIds?: string[];
  },
): { next: UserProgressState; feedback: AttemptFeedback } {
  const pseudo: BaseActivity = {
    id: uid("deliverable"),
    stage: "aplicar",
    type: "entregavel",
    title: params.title,
    prompt: params.prompt,
    rubric: [
      { id: "d-r1", title: "Clareza e completude", description: "Entrega clara, completa e coerente com o contexto.", dimension: "comunicacao", indicators: [] },
      { id: "d-r2", title: "Aplicação prática", description: "Decisões e artefatos adequados à demanda.", dimension: "pratica", indicators: [] },
    ],
    requiresResponse: true,
    allowMultipleAttempts: true,
  };
  const feedback = evaluateTextResponse(pseudo, params.content);
  const attempt: AttemptRecord = {
    id: uid("attempt"),
    activityId: pseudo.id,
    lessonId: params.lessonId,
    labId: params.labId,
    sprintId: params.sprintId,
    interviewId: params.interviewId,
    stageId: "aplicar",
    response: { text: params.content },
    submittedAt: nowIso(),
    feedback,
    status: feedback.outcome === "erro" ? "needs_retry" : "reviewed",
  };
  const evidence: PortfolioEvidence = {
    id: uid("evidence"),
    title: params.title,
    type: params.type,
    moduleId: params.moduleId,
    lessonId: params.lessonId,
    labId: params.labId,
    sprintId: params.sprintId,
    competencyIds: params.competencyIds || [],
    createdAt: nowIso(),
    updatedAt: nowIso(),
    criteria: pseudo.rubric,
    resultSummary: `${feedback.summary} (Evidência registrada com avaliação heurística; valide com execução real quando o artefato exigir ferramenta externa.)`,
    format: "text",
    content: params.content,
    attemptId: attempt.id,
    validationStatus: "avaliada_heuristica",
  };
  const satisfactory = feedback.outcome === "acerto";
  const next: UserProgressState = {
    ...state,
    attempts: [...state.attempts, attempt],
    portfolio: satisfactory ? [evidence, ...state.portfolio] : state.portfolio,
    lastActivity: { type: "deliverable", refId: satisfactory ? evidence.id : attempt.id, at: nowIso(), route: params.route, label: params.title },
  };
  return { next, feedback };
}

export function recordExternalEvidence(
  state: UserProgressState,
  params: {
    title: string;
    type: string;
    artifact: string;
    competencyDemonstrated: string;
    problemContext: string;
    toolEnvironment: string;
    commandExecuted: string;
    executionResult: string;
    evidenceReference: string;
    validationMethod: string;
    validationStatus: "execucao_informada" | "aguardando_revisao" | "executada_verificada";
    moduleId?: number;
    lessonId?: string;
    labId?: string;
    competencyIds?: string[];
    route: string;
  },
): { next: UserProgressState; error?: string } {
  const required = [
    params.title,
    params.artifact,
    params.competencyDemonstrated,
    params.problemContext,
    params.toolEnvironment,
    params.executionResult,
    params.evidenceReference,
    params.validationMethod,
  ];
  if (required.some((v) => !v.trim())) {
    return { next: state, error: "Preencha todos os campos obrigatórios da evidência externa." };
  }
  if (params.validationStatus === "executada_verificada") {
    const hasExecutionProof =
      params.commandExecuted.trim().length > 0 &&
      params.executionResult.trim().length > 0 &&
      params.evidenceReference.trim().length > 0 &&
      params.validationMethod.trim().length > 0;
    if (!hasExecutionProof) {
      return {
        next: state,
        error:
          "Para marcar como executada e verificada, informe comando, resultado, evidência/referência e método de validação.",
      };
    }
  }

  const evidence: PortfolioEvidence = {
    id: uid("evidence"),
    title: params.title.trim(),
    type: params.type.trim() || "Evidência externa",
    moduleId: params.moduleId,
    lessonId: params.lessonId?.trim() || undefined,
    labId: params.labId?.trim() || undefined,
    competencyIds: params.competencyIds || [],
    createdAt: nowIso(),
    updatedAt: nowIso(),
    criteria: [
      {
        id: "ext-r1",
        title: "Evidência declarada pelo aluno",
        description: "Registro informado pelo aluno; a verificação depende da evidência e método fornecidos.",
        dimension: "pratica",
        indicators: [],
      },
    ],
    resultSummary:
      params.validationStatus === "executada_verificada"
        ? "Execução efetivamente verificada conforme evidência e método informados pelo aluno (sem validação automática pelo QA LAB)."
        : params.validationStatus === "aguardando_revisao"
          ? "Evidência aguardando revisão/validação independente."
          : "Execução informada pelo aluno; não executada automaticamente pelo QA LAB.",
    format: "text",
    content: [
      `Artefato: ${params.artifact}`,
      `Competência demonstrada: ${params.competencyDemonstrated}`,
      `Problema/cenário: ${params.problemContext}`,
      `Ferramenta/ambiente: ${params.toolEnvironment}`,
      `Comando executado: ${params.commandExecuted || "Não informado"}`,
      `Resultado obtido: ${params.executionResult}`,
      `Evidência/referência: ${params.evidenceReference}`,
      `Método de validação: ${params.validationMethod}`,
    ].join("\n"),
    validationStatus: params.validationStatus,
    artifact: params.artifact.trim(),
    competencyDemonstrated: params.competencyDemonstrated.trim(),
    problemContext: params.problemContext.trim(),
    toolEnvironment: params.toolEnvironment.trim(),
    commandExecuted: params.commandExecuted.trim(),
    executionResult: params.executionResult.trim(),
    evidenceReference: params.evidenceReference.trim(),
    validationMethod: params.validationMethod.trim(),
  };

  return {
    next: {
      ...state,
      portfolio: [evidence, ...state.portfolio],
      lastActivity: {
        type: "external_evidence",
        refId: evidence.id,
        at: nowIso(),
        route: params.route,
        label: evidence.title,
      },
    },
  };
}
