import { getAllLessons, getModule } from "@/content/curriculum";

export function formatModuleLabel(moduleId: number, moduleTitle?: string): string {
  const mod = getModule(moduleId);
  const title = moduleTitle ?? mod?.title;
  return title ? `Módulo ${moduleId} — ${title}` : `Módulo ${moduleId}`;
}

export function formatLessonNumber(lessonId: string): string | null {
  const match = /^m\d+-l(\d+)$/i.exec(lessonId);
  if (match) return String(Number(match[1]));
  return null;
}

export function formatLessonLabel(lessonId: string): string {
  const lesson = getAllLessons().find((l) => l.id === lessonId);
  if (lesson) {
    const number = formatLessonNumber(lesson.id);
    const base = number ? `Aula ${number}` : lesson.code || "Aula";
    return `${base}: ${lesson.title}`;
  }
  const number = formatLessonNumber(lessonId);
  if (number) return `Aula ${number}`;
  return "Aula";
}

export function formatLessonReference(moduleId?: number, lessonId?: string): string {
  if (lessonId) {
    const lesson = getAllLessons().find((l) => l.id === lessonId);
    const resolvedModuleId = moduleId ?? lesson?.moduleId;
    const lessonNumber = formatLessonNumber(lessonId);
    const lessonPart = lesson
      ? `Aula ${lessonNumber ?? lesson.code}: ${lesson.title}`
      : lessonNumber
        ? `Aula ${lessonNumber}`
        : "Aula";
    if (resolvedModuleId != null) {
      return `Módulo ${resolvedModuleId} — ${lessonPart}`;
    }
    return lessonPart;
  }
  if (moduleId != null) return `Módulo ${moduleId}`;
  return "Conteúdo da formação";
}

export function formatContentReferenceLabel(moduleId?: number, lessonId?: string): string {
  return `Conteúdo de referência: ${formatLessonReference(moduleId, lessonId)}`;
}

export function formatSprintLabel(sprintId: string): string {
  const m = /^S(\d+)$/i.exec(sprintId.trim());
  if (m) return `Sprint ${Number(m[1])}`;
  return `Sprint ${sprintId}`;
}

const KNOWN_LAB_NAMES: Record<string, string> = {
  "lab-req": "Análise de requisitos, critérios de aceite e riscos",
  "lab-tcases": "Planejamento e desenho de casos de teste",
  "lab-bug": "Reporte de defeito com evidências",
  "lab-exploratory": "Sessão de teste exploratório com Test Charter",
  "lab-api": "Testes de API e análise de contrato",
};

export function formatLabLabel(labId: string): string {
  const known = KNOWN_LAB_NAMES[labId];
  if (known) return `Laboratório: ${known}`;
  const cleaned = labId
    .replace(/^lab[-_]?/i, "")
    .replace(/[-_]+/g, " ")
    .trim();
  if (!cleaned) return "Laboratório";
  return `Laboratório ${cleaned}`;
}

export function formatAttemptActivityLabel(input: {
  activityId: string;
  lessonId?: string;
  moduleId?: number;
  labId?: string;
  sprintId?: string;
  interviewId?: string;
}): string {
  const { activityId, lessonId, moduleId, labId, sprintId, interviewId } = input;

  if (interviewId || /^interview[-_]/i.test(activityId)) {
    return "Atividade de entrevista";
  }

  if (sprintId || /^deliverable-s\d+/i.test(activityId) || /^s\d+[-_]/i.test(activityId)) {
    return sprintId ? `Entrega da ${formatSprintLabel(sprintId)}` : "Entrega da simulação";
  }

  if (labId || /^lab[-_]/i.test(activityId) || /^deliverable-lab/i.test(activityId)) {
    return labId ? `Atividade do ${formatLabLabel(labId)}` : "Atividade de laboratório";
  }

  if (/^review[-_]/i.test(activityId)) {
    return "Atividade de revisão";
  }

  if (lessonId || /^m\d+-l\d+/i.test(activityId)) {
    const lessonRef = formatLessonReference(moduleId, lessonId ?? activityId);
    return `Atividade do ${lessonRef}`;
  }

  return "Atividade registrada";
}

export function formatDisplayTitle(title: string): string {
  const lesson = /^M(\d+)\.L(\d+)\s+[—-]\s+(.+)$/i.exec(title.trim());
  if (lesson) return `Módulo ${lesson[1]} — Aula ${lesson[2]}: ${lesson[3]}`;
  return title.replace(/^S(\d+)\s+[—-]\s+/i, (_, n) => `Sprint ${Number(n)} — `);
}
