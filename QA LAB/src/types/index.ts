export type ModuleStatus =
  | "nao_iniciado"
  | "em_andamento"
  | "estudado"
  | "em_revisao"
  | "exercicio_realizado"
  | "competencia_demonstrada";

export type LessonStageId =
  | "aprender"
  | "compreender"
  | "recordar"
  | "praticar"
  | "aplicar"
  | "demonstrar";

export type CompetencyDimension = "conhecimento" | "pratica" | "comunicacao" | "autonomia";

export type CompetencyState =
  | "nao_iniciado"
  | "conteudo_estudado"
  | "conhecimento_recordado"
  | "exercicio_realizado"
  | "competencia_demonstrada"
  | "competencia_aplicada";

export type ReviewOutcome = "acerto" | "parcial" | "erro";

export type ReferenceSourceCategory =
  | "ISTQB_CTFL"
  | "DOCUMENTACAO_OFICIAL"
  | "CONHECIMENTO_GERAL_QA"
  | "MENTORIA_CONFIRMADA"
  | "OUTRA";

export type ReferenceKind =
  | "livro"
  | "artigo"
  | "site"
  | "documentacao"
  | "curso"
  | "outro";

export interface Reference {
  id?: string;
  label: string;
  source: ReferenceSourceCategory;
  kind?: ReferenceKind;
  authors?: string[];
  detail?: string;
  version?: string;
  section?: string;
  year?: string;
  edition?: string;
  publisher?: string;
  url?: string;
  verified?: boolean;
  personIds?: string[];
}

export interface ReferenceMaterial {
  id: string;
  label: string;
  kind: ReferenceKind;
  source: ReferenceSourceCategory;
  authors?: string[];
  personIds?: string[];
  year?: string;
  edition?: string;
  publisher?: string;
  url?: string;
  detail: string;
  verified: boolean;
}

export interface ReferencePerson {
  id: string;
  name: string;
  role: string;
  areas: string[];
  contributions: string[];
  keyConcepts: Array<{ concept: string; qaLabApplication: string }>;
  whyItMatters: string;
  materials: ReferenceMaterial[];
  cautionNote?: string;
  verified: boolean;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  translation: string;
  definition: string;
  technicalExplanation: string;
  everydayExample: string;
  qaRoutineExample: string;
  ecommerceExample: string;
  relatedModuleIds: number[];
  references: Reference[];
}

export interface ActivityRubricCriterion {
  id: string;
  title: string;
  description: string;
  dimension: CompetencyDimension;
  indicators: string[];
}

export interface BaseActivity {
  id: string;
  stage: LessonStageId;
  type:
    | "leitura"
    | "reflexao"
    | "aberta"
    | "classificacao"
    | "situacao"
    | "comparacao"
    | "exercicio_guiado"
    | "laboratorio"
    | "simulacao"
    | "entregavel"
    | "entrevista";
  title: string;
  prompt: string;
  context?: string;
  instructions?: string[];
  rubric: ActivityRubricCriterion[];
  requiresResponse: boolean;
  allowMultipleAttempts: boolean;
}

export interface LessonStage {
  id: LessonStageId;
  title: string;
  objective: string;
  contentBlocks: ContentBlock[];
  activities: BaseActivity[];
}

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "callout"; tone: "info" | "warning" | "success" | "danger"; title: string; text: string }
  | { type: "example"; title: string; everyday?: string; technical?: string; qa?: string; ecommerce?: string }
  | { type: "terms"; termIds: string[] }
  | { type: "code"; language?: string; code: string; caption?: string };

export interface Lesson {
  id: string;
  moduleId: number;
  unitId: string;
  code: string;
  title: string;
  objective: string;
  topics?: string[];
  expectedOutcome?: string;
  stageOrder: LessonStageId[];
  stages: Record<LessonStageId, LessonStage>;
  prerequisites?: string[];
  competencies: string[];
  references: Reference[];
}

export interface Unit {
  id: string;
  moduleId: number;
  code: string;
  title: string;
  objective: string;
  lessonIds: string[];
}

export interface ModuleIntro {
  whatYouWillLearn: string[];
  syllabus: string[];
  conceptsAndTerms: string[];
  tools: Array<{ name: string; purpose: string; when: string }>;
  professionalApplication: string[];
  practicalExamples: string[];
  exercisesAndChallenges: string[];
  simulationActivities: string[];
  deliverables: string[];
  references: Reference[];
  evaluationCriteria: string[];
}

export interface Module {
  id: number;
  title: string;
  description: string;
  objectives: string[];
  unitIds: string[];
  dependencies: number[];
  competencyIds: string[];
  references: Reference[];
  intro?: ModuleIntro;
}

export interface Lab {
  id: string;
  title: string;
  type: string;
  moduleId?: number;
  sprintId?: string;
  context: string;
  objective: string;
  requiredKnowledge: string[];
  instructions: string[];
  tools: string[];
  inputs: string[];
  environment: string;
  activity: string;
  rubric: ActivityRubricCriterion[];
}

export interface SprintSimulation {
  id: string;
  title: string;
  focus: string;
  objectives: string[];
  demands: string[];
  status: "nao_iniciado" | "em_andamento" | "concluido";
}

export interface AttemptFeedback {
  summary: string;
  correctPoints: string[];
  incorrectPoints: string[];
  missingPoints: string[];
  observations?: string[];
  whyItMatters: string;
  howToImprove: string[];
  reviewConcepts: string[];
  outcome: ReviewOutcome;
  dimensionNotes: Partial<Record<CompetencyDimension, string>>;
  evaluatedAt: string;
}

export interface AttemptRecord {
  id: string;
  activityId: string;
  lessonId?: string;
  labId?: string;
  sprintId?: string;
  interviewId?: string;
  stageId?: LessonStageId;
  response: unknown;
  submittedAt: string;
  feedback?: AttemptFeedback;
  status: "submitted" | "reviewed" | "needs_retry";
}

export interface LessonProgress {
  lessonId: string;
  moduleId: number;
  visitedStageIds: LessonStageId[];
  currentStageId: LessonStageId;
  completedStageIds: LessonStageId[];
  attempts: AttemptRecord[];
  studiedAt?: string;
  lastActivityAt?: string;
}

export interface ModuleProgress {
  moduleId: number;
  status: ModuleStatus;
  startedAt?: string;
  lastActivityAt?: string;
  studiedLessonIds: string[];
  demonstratedCompetencyIds: string[];
}

export interface CompetencyProgress {
  competencyId: string;
  state: CompetencyState;
  evidenceIds: string[];
  lastUpdatedAt?: string;
  notes?: string;
  dimensionScores?: Partial<Record<CompetencyDimension, ReviewOutcome>>;
}

export interface ReviewItem {
  id: string;
  concept: string;
  lessonId?: string;
  moduleId?: number;
  reason: string;
  question: string;
  lastAttemptId?: string;
  nextReviewAt: string;
  intervalDays: number;
  history: Array<{ at: string; outcome: ReviewOutcome; attemptId?: string }>;
  status: "pendente" | "concluida" | "reagendada";
}

export interface PortfolioEvidence {
  id: string;
  title: string;
  type: string;
  moduleId?: number;
  lessonId?: string;
  competencyIds: string[];
  labId?: string;
  sprintId?: string;
  createdAt: string;
  updatedAt: string;
  criteria: ActivityRubricCriterion[];
  resultSummary?: string;
  format: "markdown" | "json" | "csv" | "text";
  content: string;
  attemptId?: string;
  validationStatus?:
    | "respondida"
    | "resposta_registrada"
    | "avaliada_heuristica"
    | "execucao_informada"
    | "aguardando_revisao"
    | "executada_validada"
    | "executada_verificada";
  artifact?: string;
  competencyDemonstrated?: string;
  problemContext?: string;
  toolEnvironment?: string;
  commandExecuted?: string;
  executionResult?: string;
  evidenceReference?: string;
  validationMethod?: string;
}

export interface InterviewSession {
  id: string;
  kind: "recrutador" | "tecnica" | "comportamental" | "desafio" | "lider_tecnico";
  questionId?: string;
  prompt: string;
  response?: string;
  feedback?: AttemptFeedback;
  createdAt: string;
  updatedAt: string;
}

export interface AccessibilityPreferences {
  fontScaleIndex: number;
  highContrast: boolean;
  theme: "dark" | "light";
}

export interface UserProgressState {
  schemaVersion: number;
  student: { name?: string; createdAt: string; updatedAt: string };
  preferences: AccessibilityPreferences;
  modules: Record<string, ModuleProgress>;
  lessons: Record<string, LessonProgress>;
  competencies: Record<string, CompetencyProgress>;
  attempts: AttemptRecord[];
  reviews: ReviewItem[];
  portfolio: PortfolioEvidence[];
  interviews: InterviewSession[];
  lastActivity?: { type: string; refId: string; at: string; route: string; label: string };
  exportMeta?: { lastExportAt?: string };
}
