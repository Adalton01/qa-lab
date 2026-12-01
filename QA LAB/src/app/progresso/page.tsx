"use client";

import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { useProgress } from "@/lib/persistence/client";
import { getModules } from "@/content/curriculum";

const statusLabel: Record<string, string> = {
  nao_iniciado: "Não iniciado",
  em_andamento: "Em andamento",
  estudado: "Estudado",
  em_revisao: "Em revisão",
  exercicio_realizado: "Exercício realizado",
  competencia_demonstrada: "Competência demonstrada",
};

export default function ProgressoPage() {
  const { state, ready } = useProgress();
  const modules = getModules();
  const studiedLessons = Object.values(state.lessons).filter((l) => l.visitedStageIds.length > 0).length;
  const completedLessons = Object.values(state.lessons).filter((l) => l.completedStageIds.length >= 6).length;
  const recordedKnowledge = state.attempts.filter((a) => a.stageId === "recordar").length;
  const exercisesDone = state.attempts.filter((a) => a.stageId === "praticar" || a.stageId === "aplicar" || a.stageId === "demonstrar").length;
  const demonstrated = state.attempts.filter((a) => a.feedback?.outcome === "acerto" && a.stageId === "demonstrar").length;
  const applied = state.attempts.filter((a) => a.feedback?.outcome === "acerto" && a.stageId === "aplicar").length;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Meu progresso</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Evolução real de aprendizagem e competências</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          O sistema diferencia cinco estados: conteúdo estudado, conhecimento recordado, exercício realizado, competência demonstrada e competência aplicada. Nenhuma porcentagem única representa todas essas dimensões.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Estados de progresso</CardTitle>
          <CardDescription>Registrados com base em interações e evidências verificáveis.</CardDescription>
          <ul className="mt-4 space-y-2 text-sm text-text-secondary">
            <li><span className="font-medium text-text-primary">Conteúdo estudado:</span> {studiedLessons} aula(s) com etapas visitadas ({completedLessons} com todas as etapas concluídas).</li>
            <li><span className="font-medium text-text-primary">Conhecimento recordado:</span> {recordedKnowledge} tentativa(s) em etapas de recuperação ativa.</li>
            <li><span className="font-medium text-text-primary">Exercício realizado:</span> {exercisesDone} tentativa(s) em prática/aplicação/demonstração.</li>
            <li><span className="font-medium text-text-primary">Competência demonstrada:</span> {demonstrated} evidência(s) com resultado adequado na etapa Demonstrar.</li>
            <li><span className="font-medium text-text-primary">Competência aplicada:</span> {applied} evidência(s) com resultado adequado na etapa Aplicar.</li>
          </ul>
          {!ready && <p className="mt-3 text-sm text-text-muted">Carregando registros...</p>}
        </Card>

        <Card>
          <CardTitle>Critérios de avaliação de competências</CardTitle>
          <CardDescription>Cada competência é avaliada em quatro dimensões.</CardDescription>
          <ul className="mt-4 space-y-2 text-sm text-text-secondary">
            <li><span className="font-medium text-accent-blue">Conhecimento:</span> o aluno sabe explicar?</li>
            <li><span className="font-medium text-accent-green">Prática:</span> consegue executar?</li>
            <li><span className="font-medium text-accent-orange">Comunicação:</span> consegue documentar e explicar?</li>
            <li><span className="font-medium text-accent-blue">Autonomia:</span> consegue decidir com justificativa?</li>
          </ul>
          <p className="mt-4 text-sm text-text-muted">Competências não são marcadas como dominadas por acerto isolado.</p>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle>Progresso por módulo</CardTitle>
          <CardDescription>Estado calculado a partir de aulas, tentativas e revisões registradas.</CardDescription>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {modules.map((m) => {
              const mp = state.modules[String(m.id)];
              return (
                <div key={m.id} className="rounded-xl border border-border-subtle bg-bg-secondary p-3">
                  <p className="text-sm font-medium text-text-primary">Módulo {m.id} — {m.title}</p>
                  <p className="mt-1 text-sm text-text-secondary">Situação: {statusLabel[mp?.status ?? "nao_iniciado"]}</p>
                  <p className="mt-1 text-xs text-text-muted">Aulas com atividade registrada: {mp?.studiedLessonIds?.length ?? 0}</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
