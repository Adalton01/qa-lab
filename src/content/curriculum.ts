import type { BaseActivity, Lesson, LessonStage, LessonStageId } from "@/types";
import { modules, units, mkRubric, stage } from "./modules";
import { moduleContent } from "./moduleContent";

const STAGE_ORDER: LessonStageId[] = ["aprender", "compreender", "recordar", "praticar", "aplicar", "demonstrar"];

function activity(
  id: string,
  stageId: LessonStageId,
  type: BaseActivity["type"],
  title: string,
  prompt: string,
  dimensions: Array<"conhecimento" | "pratica" | "comunicacao" | "autonomia">,
): BaseActivity {
  return {
    id,
    stage: stageId,
    type,
    title,
    prompt,
    rubric: dimensions.map((d, i) =>
      mkRubric(
        `${id}-r${i + 1}`,
        d === "conhecimento" ? "Conhecimento" : d === "pratica" ? "Prática" : d === "comunicacao" ? "Comunicação" : "Autonomia",
        d,
        d === "conhecimento"
          ? "Explica conceitos e critérios com precisão adequada."
          : d === "pratica"
            ? "Executa/análise e propõe passos coerentes e aplicáveis."
            : d === "comunicacao"
              ? "Comunica com clareza, estrutura e evidências."
              : "Justifica decisões e considera trade-offs/riscos.",
      ),
    ),
    requiresResponse: true,
    allowMultipleAttempts: true,
  };
}

function buildLesson(moduleId: number): Lesson[] {
  const m = modules.find((x) => x.id === moduleId)!;
  const content = moduleContent.find((c) => c.moduleId === moduleId);
  if (!content) return [];
  return content.lessons.map((seed) => {
    const stages: Record<LessonStageId, LessonStage> = {
      aprender: stage("aprender", "Aprender", "Apresentar conceitos, contexto e vocabulário.", [
        ...seed.learn,
        { type: "paragraph", text: `Objetivo da aula: ${seed.objective}` },
      ]),
      compreender: stage(
        "compreender",
        "Compreender",
        "Conectar conceito, exemplo e aplicação no contexto de QA.",
        [
          { type: "paragraph", text: seed.understand.text },
          { type: "example", title: "Exemplos contextualizados", everyday: seed.understand.example.everyday, technical: seed.understand.example.technical, qa: seed.understand.example.qa, ecommerce: seed.understand.example.ecommerce },
        ],
        [activity(`${seed.id}-a-comp`, "compreender", "comparacao", "Compreensão aplicada", seed.understand.activityPrompt, ["conhecimento", "comunicacao"])],
      ),
      recordar: stage(
        "recordar",
        "Recordar",
        "Recuperar conhecimentos sem consultar respostas prontas (Active Recall).",
        [{ type: "paragraph", text: "Responda com suas palavras antes de receber feedback. O foco é recuperação ativa, não releitura passiva." }],
        [activity(`${seed.id}-a-rec`, "recordar", "aberta", "Recuperação ativa", seed.recall.question, ["conhecimento"])],
      ),
      praticar: stage(
        "praticar",
        "Praticar",
        "Exercitar em cenários guiados com análise e justificativa.",
        [{ type: "paragraph", text: "Aplique os conceitos em um cenário prático. Detalhe passos, riscos e evidências." }],
        [activity(`${seed.id}-a-prat`, "praticar", "exercicio_guiado", "Exercício guiado", seed.practice.prompt, ["pratica", "conhecimento", "comunicacao"])],
      ),
      aplicar: stage(
        "aplicar",
        "Aplicar",
        "Tomar decisões em contexto próximo da rotina profissional.",
        [{ type: "paragraph", text: "Produza um artefato ou decisão fundamentada para o e-commerce fictício, considerando critérios e evidências." }],
        [activity(`${seed.id}-a-apl`, "aplicar", "laboratorio", "Aplicação contextual", seed.apply.prompt, ["pratica", "autonomia", "comunicacao"])],
      ),
      demonstrar: stage(
        "demonstrar",
        "Demonstrar",
        "Evidenciar competência com critério, decisão e evidência verificável.",
        [{ type: "paragraph", text: "Demonstre competência explicando decisão, critério e evidência. Competência demonstrada depende de evidência avaliada, não de clique de conclusão." }],
        [activity(`${seed.id}-a-dem`, "demonstrar", "entregavel", "Evidência de competência", seed.demonstrate.prompt, ["conhecimento", "pratica", "comunicacao", "autonomia"])],
      ),
    };
    return {
      id: seed.id,
      moduleId,
      unitId: `m${moduleId}-u1`,
      code: seed.code,
      title: seed.title,
      objective: seed.objective,
      topics: seed.topics,
      expectedOutcome: seed.expectedOutcome ?? `Ao concluir, você deve conseguir ${seed.objective.charAt(0).toLowerCase()}${seed.objective.slice(1)} e apresentar evidências coerentes com os critérios das atividades.`,
      stageOrder: STAGE_ORDER,
      stages,
      competencies: m.competencyIds,
      references: seed.references,
    };
  });
}

export const lessons: Lesson[] = modules.flatMap((m) => buildLesson(m.id));

export function getModule(moduleId: number) {
  return modules.find((m) => m.id === moduleId);
}
export function getModules() {
  return modules;
}
export function getUnitsByModule(moduleId: number) {
  return units.filter((u) => u.moduleId === moduleId);
}
export function getLessonsByModule(moduleId: number) {
  return lessons.filter((l) => l.moduleId === moduleId);
}
export function getLesson(moduleId: number, lessonId: string) {
  return lessons.find((l) => l.moduleId === moduleId && l.id === lessonId);
}
export function getLessonById(lessonId: string) {
  return lessons.find((l) => l.id === lessonId);
}
export function getAllLessons() {
  return lessons;
}
export { units };
