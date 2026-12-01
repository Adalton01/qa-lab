"use client";

import Link from "next/link";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { getModules, getLessonsByModule } from "@/content/curriculum";
import { useProgress } from "@/lib/persistence/client";
import type { ModuleStatus } from "@/types";

const STATUS_LABEL: Record<ModuleStatus, string> = {
  nao_iniciado: "Não iniciado",
  em_andamento: "Em andamento",
  estudado: "Estudado",
  em_revisao: "Em revisão",
  exercicio_realizado: "Exercício realizado",
  competencia_demonstrada: "Competência demonstrada",
};

export default function FormacaoPage() {
  const { state, ready } = useProgress();
  const modules = getModules();

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Minha formação</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Trilha curricular em 13 módulos</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          A formação integra preparação profissional, simulação da rotina de um QA e formação técnica.
          Os estados exibidos refletem seu progresso real: conteúdo estudado não significa competência demonstrada.
        </p>
        {!ready && <p className="mt-2 text-sm text-text-muted">Carregando progresso salvo...</p>}
      </header>

      <div className="grid gap-4">
        {modules.map((mod) => {
          const lessons = getLessonsByModule(mod.id);
          const mp = state.modules[String(mod.id)];
          const status = mp?.status ?? "nao_iniciado";
          const studiedCount = mp?.studiedLessonIds?.length ?? 0;
          const actionLabel =
            status === "nao_iniciado"
              ? "Iniciar módulo"
              : status === "competencia_demonstrada"
                ? "Revisar módulo"
                : "Continuar módulo";
          return (
            <Card key={mod.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Módulo {mod.id}</p>
                  <CardTitle className="mt-1 text-lg">
                    <Link href={`/formacao/${mod.id}`} className="hover:text-accent-blue hover:underline">
                      {mod.title}
                    </Link>
                  </CardTitle>
                  <CardDescription>{mod.description}</CardDescription>
                  <p className="mt-3 text-sm text-text-secondary"><span className="font-medium text-text-primary">Objetivo:</span> {mod.objectives[0]}</p>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-text-muted">Situação atual</dt>
                      <dd className="mt-0.5 font-medium text-text-primary">{STATUS_LABEL[status]}</dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">Unidades e aulas</dt>
                      <dd className="mt-0.5 text-text-secondary">{lessons.length} aulas disponíveis na sala de aula do módulo.</dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">Dependências</dt>
                      <dd className="mt-0.5 text-text-secondary">{mod.dependencies.length ? mod.dependencies.map((d) => `Módulo ${d}`).join(", ") : "Nenhuma."}</dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">Progresso registrado</dt>
                      <dd className="mt-0.5 text-text-secondary">{studiedCount} aula(s) com atividade registrada.</dd>
                    </div>
                  </dl>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <span className="inline-flex rounded-full border border-border-subtle bg-bg-secondary px-3 py-1 text-xs font-medium text-text-secondary">
                    {STATUS_LABEL[status]}
                  </span>
                  <Link href={`/formacao/${mod.id}`} className="inline-flex min-h-11 min-w-40 items-center justify-center rounded-lg bg-accent-blue-action px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2">
                    {actionLabel}
                  </Link>
                </div>
              </div>
              <p className="mt-4 text-sm text-text-muted">
                Cada aula possui as seis etapas (Aprender, Compreender, Recordar, Praticar, Aplicar e Demonstrar), com atividades, critérios de avaliação e feedback.
                Competências são registradas somente com base em suas interações e evidências.
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
