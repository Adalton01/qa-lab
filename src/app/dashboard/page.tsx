"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpenCheck, Compass, RotateCcw, Sparkles } from "lucide-react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { formatAttemptActivityLabel, formatDisplayTitle, formatLessonLabel } from "@/lib/formatters/labels";
import { useProgress } from "@/lib/persistence/client";
import { getLessonsByModule, getModules } from "@/content/curriculum";

function EmptyState({ text }: { text: string }) {
  return <p className="mt-3 text-sm text-text-muted">{text}</p>;
}

const statusLabel: Record<string, string> = {
  nao_iniciado: "Não iniciado",
  em_andamento: "Em andamento",
  estudado: "Estudado",
  em_revisao: "Em revisão",
  exercicio_realizado: "Exercício realizado",
  competencia_demonstrada: "Competência demonstrada",
};

export default function DashboardPage() {
  const { state, ready } = useProgress();
  const [now, setNow] = useState<number>(0);
  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
  }, []);
  const modules = getModules();
  const moduleProgresses = modules.map((m) => ({ module: m, progress: state.modules[String(m.id)] }));
  const started = moduleProgresses.filter((m) => m.progress && m.progress.status !== "nao_iniciado");
  const current = started[started.length - 1] || moduleProgresses[0];
  const pendingReviews = state.reviews.filter((r) => r.status !== "concluida" && (now === 0 || new Date(r.nextReviewAt).getTime() <= now + 7 * 86400000));
  const demonstrated = state.attempts.filter((a) => a.feedback?.outcome === "acerto" && (a.stageId === "demonstrar" || a.stageId === "aplicar"));
  const needsReinforcement = state.attempts.filter((a) => a.feedback && a.feedback.outcome !== "acerto");
  const recent = [...state.attempts].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 5);
  const lessonsInProgress = Object.values(state.lessons).filter((l) => l.visitedStageIds.length > 0 && l.completedStageIds.length < 6);

  let nextRecommendation: { label: string; route: string } | null = null;
  if (state.lastActivity) {
    // if last was a lesson stage, recommend continue; else first unstarted module lesson
  }
  for (const m of modules) {
    const lessons = getLessonsByModule(m.id);
    for (const l of lessons) {
      const lp = state.lessons[l.id];
      if (!lp || lp.completedStageIds.length < 6) {
        nextRecommendation = { label: `${formatLessonLabel(l.id)} (Módulo ${m.id})`, route: `/formacao/${m.id}/${l.id}` };
        break;
      }
    }
    if (nextRecommendation) break;
  }

  const totalLessons = modules.reduce((acc, m) => acc + getLessonsByModule(m.id).length, 0);
  const studiedLessons = Object.values(state.lessons).filter((l) => l.visitedStageIds.length > 0).length;
  const completedLessons = Object.values(state.lessons).filter((l) => l.completedStageIds.length >= 6).length;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border-subtle bg-gradient-to-br from-surface to-bg-secondary p-6">
        <p className="text-sm font-medium text-accent-blue">Dashboard</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary sm:text-3xl">
          Olá! Bem-vindo(a) ao QA LAB.
        </h1>
        <p className="mt-3 max-w-3xl text-base text-text-secondary">
          Ambiente de formação em Quality Assurance (QA): aprenda, pratique, participe de simulações e demonstre competências com evidências reais.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/formacao" className="inline-flex items-center gap-2 rounded-lg bg-accent-blue-action px-4 py-2.5 text-sm font-medium text-white transition hover:brightness-110">
            <Compass className="h-4 w-4" aria-hidden="true" />
            Explorar minha formação
          </Link>
          <Link href="/configuracoes" className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-text-primary transition hover:bg-surface-elevated">
            Ajustar acessibilidade e preferências
          </Link>
        </div>
      </section>

      <Card className="border-accent-blue/30 bg-accent-blue-soft/40">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Continue de onde você parou</CardTitle>
            <CardDescription>Retome sua última atividade válida com segurança.</CardDescription>
          </div>
          <Sparkles className="h-5 w-5 text-accent-blue" aria-hidden="true" />
        </div>
        {state.lastActivity ? (
          <div className="mt-3">
            <p className="text-sm text-text-primary font-medium">{formatDisplayTitle(state.lastActivity.label)}</p>
            <p className="mt-1 text-sm text-text-muted">Último registro: {new Date(state.lastActivity.at).toLocaleString("pt-BR")}</p>
            <Link href={state.lastActivity.route} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-accent-blue hover:underline">
              Continuar <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <EmptyState text="Nenhuma atividade registrada ainda. Ao iniciar uma aula, exercício ou laboratório, você poderá retomar por aqui." />
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardTitle>Progresso geral da formação</CardTitle>
          <CardDescription>Visão consolidada baseada em registros reais.</CardDescription>
          {studiedLessons > 0 ? (
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              <li>Aulas com registro: <span className="font-medium text-text-primary">{studiedLessons}</span> de {totalLessons}</li>
              <li>Aulas com todas as etapas concluídas: <span className="font-medium text-text-primary">{completedLessons}</span></li>
              <li>Tentativas registradas: <span className="font-medium text-text-primary">{state.attempts.length}</span></li>
              <li>Módulos iniciados: <span className="font-medium text-text-primary">{started.length}</span> de {modules.length}</li>
            </ul>
          ) : (
            <EmptyState text="Progresso ainda não disponível. Nenhum conteúdo, exercício ou competência foi registrado." />
          )}
        </Card>

        <Card>
          <CardTitle>Módulo atual</CardTitle>
          <CardDescription>Módulo em destaque conforme sua trilha.</CardDescription>
          <p className="mt-3 text-sm font-medium text-text-primary">Módulo {current.module.id} — {current.module.title}</p>
          <p className="mt-1 text-sm text-text-secondary">Situação: {statusLabel[current.progress?.status ?? "nao_iniciado"]}</p>
          <Link href={`/formacao/${current.module.id}`} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent-blue hover:underline">
            Abrir módulo <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>

        <Card>
          <CardTitle>Próxima aula recomendada</CardTitle>
          <CardDescription>Baseada na sequência e no que ainda não foi concluído.</CardDescription>
          {nextRecommendation ? (
            <>
              <p className="mt-3 text-sm text-text-primary">{nextRecommendation.label}</p>
              <Link href={nextRecommendation.route} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent-blue hover:underline">
                Ir para a aula <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <EmptyState text="Inicie a formação para receber recomendações." />
          )}
        </Card>

        <Card>
          <CardTitle>Aulas em andamento</CardTitle>
          <CardDescription>Aulas com etapas iniciadas e não totalmente concluídas.</CardDescription>
          {lessonsInProgress.length ? (
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              {lessonsInProgress.slice(0, 5).map((l) => (
                <li key={l.lessonId}><Link href={`/formacao/${l.moduleId}/${l.lessonId}`} className="text-accent-blue hover:underline">{formatLessonLabel(l.lessonId)}</Link> — {l.completedStageIds.length}/6 etapas concluídas</li>
              ))}
            </ul>
          ) : <EmptyState text="Nenhuma aula em andamento." />}
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Revisões pendentes</CardTitle>
              <CardDescription>Recuperação ativa e repetição espaçada.</CardDescription>
            </div>
            <RotateCcw className="h-4 w-4 text-accent-orange" aria-hidden="true" />
          </div>
          {pendingReviews.length ? (
            <p className="mt-3 text-sm text-text-secondary">Você tem <span className="font-medium text-text-primary">{pendingReviews.length}</span> item(ns) para revisar.</p>
          ) : <EmptyState text="Nenhuma revisão pendente no momento." />}
          <Link href="/revisoes" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent-blue hover:underline">
            Abrir Revisões <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>

        <Card>
          <CardTitle>Competências desenvolvidas</CardTitle>
          <CardDescription>Evidências em atividades de aplicação/demonstração com resultado positivo.</CardDescription>
          {demonstrated.length ? <p className="mt-3 text-sm text-text-secondary">{demonstrated.length} evidência(s) registrada(s) com resultado adequado.</p> : <EmptyState text="Nenhuma competência demonstrada ainda." />}
        </Card>

        <Card>
          <CardTitle>Competências que precisam de reforço</CardTitle>
          <CardDescription>Identificadas a partir de tentativas e feedbacks.</CardDescription>
          {needsReinforcement.length ? <p className="mt-3 text-sm text-text-secondary">{needsReinforcement.length} tentativa(s) indicam pontos para revisão e melhoria.</p> : <EmptyState text="Nenhuma necessidade de reforço identificada no momento." />}
        </Card>

        <Card>
          <CardTitle>Últimas atividades</CardTitle>
          <CardDescription>Histórico recente de tentativas registradas.</CardDescription>
          {recent.length ? (
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              {recent.map((a) => <li key={a.id}>{new Date(a.submittedAt).toLocaleString("pt-BR")} — {formatAttemptActivityLabel(a)} ({a.feedback?.outcome ?? a.status})</li>)}
            </ul>
          ) : <EmptyState text="Nenhuma atividade registrada." />}
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Últimas evidências no portfólio</CardTitle>
              <CardDescription>Artefatos profissionais produzidos por você.</CardDescription>
            </div>
            <BookOpenCheck className="h-4 w-4 text-accent-green" aria-hidden="true" />
          </div>
          {state.portfolio.length ? (
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              {[...state.portfolio].slice(-3).reverse().map((e) => <li key={e.id}>{formatDisplayTitle(e.title)} — {new Date(e.updatedAt).toLocaleDateString("pt-BR")}</li>)}
            </ul>
          ) : <EmptyState text="Nenhuma evidência no portfólio ainda." />}
          <Link href="/portfolio" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent-blue hover:underline">
            Abrir Meu portfólio <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </div>
      {!ready && <p className="text-sm text-text-muted">Carregando dados salvos...</p>}
    </div>
  );
}
