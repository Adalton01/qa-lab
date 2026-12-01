"use client";

import Link from "next/link";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getLessonsByModule, getModule, getUnitsByModule } from "@/content/curriculum";
import { getReferencePeopleByIds } from "@/content/referencePeople";
import { formatLessonNumber } from "@/lib/formatters/labels";
import { useProgress } from "@/lib/persistence/client";
import type { Lesson, Reference } from "@/types";

function lessonStatus(lesson: Lesson, state: ReturnType<typeof useProgress>["state"]) {
  const lp = state.lessons[lesson.id];
  if (!lp || (lp.visitedStageIds.length <= 1 && lp.attempts.length === 0 && lp.completedStageIds.length === 0)) return "Não iniciada";
  const hasDemo = lp.attempts.some((a) => a.stageId === "demonstrar" && a.feedback && a.feedback.outcome !== "erro");
  const hasExercise = lp.attempts.some((a) => a.stageId === "praticar" || a.stageId === "aplicar" || a.stageId === "demonstrar");
  const hasRecord = lp.attempts.some((a) => a.stageId === "recordar") || lp.completedStageIds.includes("recordar");
  const studied = lp.visitedStageIds.length >= 4 || lp.completedStageIds.length >= 3;
  if (hasDemo) return "Competência demonstrada";
  if (hasExercise) return "Exercício realizado";
  if (hasRecord) return "Conhecimento recordado";
  if (studied) return "Conteúdo estudado";
  return "Em andamento";
}

function refCategory(source: string) {
  switch (source) {
    case "ISTQB_CTFL": return "Conteúdo fundamentado no ISTQB/CTFL";
    case "DOCUMENTACAO_OFICIAL": return "Documentação oficial de ferramenta/norma";
    case "MENTORIA_CONFIRMADA": return "Conteúdo efetivamente estudado na Mentoria Testes & Qualidade de Software (confirmado)";
    case "OUTRA": return "Autor/livro/material técnico reconhecido";
    default: return "Conhecimento técnico complementar / boas práticas de QA";
  }
}

function RefList({ refs }: { refs: Reference[] }) {
  if (!refs.length) return <p className="mt-1 text-sm text-text-muted">Nenhuma referência específica listada.</p>;
  return (
    <ul className="mt-2 space-y-2 text-sm text-text-secondary">
      {refs.map((r, i) => (
        <li key={`${r.label}-${i}`} className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
          <p className="font-medium text-text-primary">{r.label}{r.version ? ` (${r.version})` : ""}</p>
          <p className="text-xs text-accent-blue">{refCategory(r.source)}</p>
          {r.detail && <p className="mt-1">{r.detail}</p>}
          {r.section && <p className="mt-1 text-xs text-text-muted">Seção/escopo: {r.section}</p>}
          {r.url && <p className="mt-1"><a href={r.url} target="_blank" rel="noreferrer" className="text-accent-blue underline">Acessar fonte</a></p>}
        </li>
      ))}
    </ul>
  );
}

function SectionList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="font-medium text-text-primary">{title}</p>
      {items.length ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text-secondary">{items.map((it) => <li key={it}>{it}</li>)}</ul>
      ) : <p className="mt-1 text-sm text-text-muted">Informação não especificada neste módulo.</p>}
    </div>
  );
}

export function ModuleDetailClient({ moduleId }: { moduleId: number }) {
  const { state } = useProgress();
  const mod = getModule(moduleId);
  if (!mod) {
    return <div className="space-y-4"><h1 className="text-xl font-semibold text-text-primary">Módulo não encontrado</h1><Link href="/formacao" className="text-accent-blue hover:underline">← Voltar para Minha formação</Link></div>;
  }
  const units = getUnitsByModule(moduleId);
  const lessons = getLessonsByModule(moduleId);
  const mp = state.modules[String(moduleId)];
  const intro = mod.intro;
  const resumeLesson =
    lessons.find((lesson) => {
      const lp = state.lessons[lesson.id];
      return lp && lp.completedStageIds.length < lesson.stageOrder.length;
    }) ??
    lessons.find((lesson) => state.lessons[lesson.id]) ??
    lessons[0];
  const moduleActionLabel =
    mp?.status === "nao_iniciado" || !mp?.status
      ? "Iniciar módulo"
      : mp.status === "competencia_demonstrada"
        ? "Revisar módulo"
        : "Continuar módulo";
  const personIds = Array.from(new Set([
    ...(intro?.references ?? mod.references).flatMap((r) => r.personIds ?? []),
    ...lessons.flatMap((l) => (l.references ?? []).flatMap((r) => r.personIds ?? [])),
  ]));
  const modulePeople = getReferencePeopleByIds(personIds);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Módulo {mod.id}</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">{mod.title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">{mod.description}</p>
        <p className="mt-2 text-sm text-text-muted">Situação do módulo: <span className="font-medium text-text-primary">{mp?.status?.replaceAll("_", " ") ?? "não iniciado"}</span></p>
        <p className="mt-1 text-sm text-text-secondary"><span className="font-medium text-text-primary">Objetivo do módulo:</span> {mod.objectives[0] ?? mod.description}</p>
        {resumeLesson && (
          <Link
            href={`/formacao/${mod.id}/${resumeLesson.id}`}
            className="mt-5 inline-flex min-h-12 min-w-44 items-center justify-center rounded-lg bg-accent-blue-action px-6 py-3 text-base font-semibold text-white shadow-md transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2"
          >
            {moduleActionLabel}
          </Link>
        )}
      </header>

      <Card>
        <CardTitle>1. Objetivos e visão geral do módulo</CardTitle>
        <CardDescription>O que este módulo busca desenvolver e como ele se conecta à sua formação em QA.</CardDescription>
        <div className="mt-4 space-y-4">
          <SectionList title="Objetivos" items={mod.objectives} />
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="font-medium text-text-primary">Dependências</p>
              <p className="mt-1 text-text-secondary">{mod.dependencies.length ? mod.dependencies.map((d) => `Módulo ${d}`).join(", ") : "Nenhuma. Este módulo pode ser iniciado sem pré-requisitos formais na trilha."}</p>
            </div>
            <div>
              <p className="font-medium text-text-primary">Por que é importante</p>
              <p className="mt-1 text-text-secondary">Cada módulo contribui para capacidades usadas na rotina de um QA: compreender demandas, analisar riscos, testar com evidências, comunicar resultados e atuar com autonomia progressiva no e-commerce fictício e em contextos profissionais.</p>
            </div>
          </div>
        </div>
      </Card>

      {intro && (
        <>
          <Card>
            <CardTitle>2. O que será aprendido e conteúdo programático</CardTitle>
            <CardDescription>Assuntos concretos abordados neste módulo, organizados para estudo progressivo.</CardDescription>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <SectionList title="O que será aprendido" items={intro.whatYouWillLearn} />
              <SectionList title="Conteúdo programático detalhado (aulas e temas)" items={intro.syllabus} />
            </div>
          </Card>

          <Card>
            <CardTitle>3. Conceitos, terminologias e ferramentas</CardTitle>
            <CardDescription>Vocabulário e recursos que você encontrará ao longo do módulo.</CardDescription>
            <div className="mt-4 space-y-4">
              <SectionList title="Conceitos e terminologias importantes" items={intro.conceptsAndTerms} />
              <div>
                <p className="font-medium text-text-primary">Ferramentas utilizadas, motivo e momento de uso</p>
                {intro.tools.length ? (
                  <ul className="mt-2 space-y-2 text-sm text-text-secondary">
                    {intro.tools.map((t) => (
                      <li key={t.name} className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
                        <p className="font-medium text-text-primary">{t.name}</p>
                        <p className="mt-1"><span className="font-medium">Por que usar:</span> {t.purpose}</p>
                        <p className="mt-1"><span className="font-medium">Quando é utilizada:</span> {t.when}</p>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-1 text-sm text-text-muted">Ferramentas específicas serão apresentadas quando pedagogicamente pertinentes.</p>}
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle>4. Aplicação profissional, exemplos e prática</CardTitle>
            <CardDescription>Conexão entre teoria, rotina de QA e o e-commerce fictício.</CardDescription>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <SectionList title="Aplicação no cotidiano profissional de QA" items={intro.professionalApplication} />
              <SectionList title="Exemplos práticos" items={intro.practicalExamples} />
              <SectionList title="Exercícios e desafios previstos" items={intro.exercisesAndChallenges} />
              <SectionList title="Atividades na simulação profissional (e-commerce fictício)" items={intro.simulationActivities} />
            </div>
          </Card>

          <Card>
            <CardTitle>5. Entregáveis, avaliação e referências</CardTitle>
            <CardDescription>O que você deve produzir, como será avaliado e em quais fontes o conteúdo se apoia.</CardDescription>
            <div className="mt-4 space-y-4">
              <SectionList title="Entregáveis e evidências esperadas" items={intro.deliverables} />
              <SectionList title="Critérios de avaliação e conclusão" items={intro.evaluationCriteria} />
              <div>
                <p className="font-medium text-text-primary">Referências bibliográficas, autores, normas e documentações (contextualizadas)</p>
                <p className="mt-1 text-sm text-text-secondary">As referências são categorizadas (ISTQB/CTFL, documentação oficial, autores/obras reconhecidas, conhecimento técnico complementar). Conteúdos da mentoria só são atribuídos quando confirmados; citações/atribuições não verificadas não são inventadas.</p>
                <RefList refs={intro.references.length ? intro.references : mod.references} />
              </div>
              <div>
                <p className="font-medium text-text-primary">Pessoas de referência relacionadas</p>
                <p className="mt-1 text-sm text-text-secondary">Especialistas cujas contribuições ajudam a fundamentar este módulo. Consulte os perfis completos para contexto, fontes confiáveis e aplicação prática no QA LAB.</p>
                {modulePeople.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {modulePeople.map((person) => (
                      <Link key={person.id} href="/formacao/referencias" className="rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-sm hover:border-accent-purple/40 hover:bg-surface-elevated">
                        <span className="font-medium text-text-primary">{person.name}</span>
                        <span className="ml-2"><Badge tone="purple">Perfil</Badge></span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-text-muted">Este módulo não possui pessoas de referência específicas cadastradas; consulte a página consolidada para referências transversais.</p>
                )}
                <p className="mt-2 text-sm"><Link href="/formacao/referencias" className="text-accent-blue underline underline-offset-2">Ver todos os perfis de Pessoas de Referência</Link></p>
              </div>
            </div>
          </Card>
        </>
      )}

      {!intro && (
        <Card>
          <CardTitle>Referências indicadas</CardTitle>
          <RefList refs={mod.references} />
          <div className="mt-4">
            <p className="font-medium text-text-primary">Pessoas de referência relacionadas</p>
            {modulePeople.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {modulePeople.map((person) => (
                  <Link key={person.id} href="/formacao/referencias" className="rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-sm hover:border-accent-purple/40 hover:bg-surface-elevated">
                    <span className="font-medium text-text-primary">{person.name}</span>
                    <span className="ml-2"><Badge tone="purple">Perfil</Badge></span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-text-muted">Consulte a página consolidada para referências transversais.</p>
            )}
            <p className="mt-2 text-sm"><Link href="/formacao/referencias" className="text-accent-blue underline underline-offset-2">Ver todos os perfis de Pessoas de Referência</Link></p>
          </div>
        </Card>
      )}

      {units.map((u) => (
        <Card key={u.id}>
          <CardTitle>Percurso de aprendizagem — {u.code} · {u.title}</CardTitle>
          <CardDescription>{u.objective}</CardDescription>
          <div className="mt-4 grid gap-3">
            {lessons.filter((l) => l.unitId === u.id).map((l) => {
              const st = lessonStatus(l, state);
              return (
                <Link key={l.id} href={`/formacao/${mod.id}/${l.id}`} className="rounded-xl border border-border-subtle bg-bg-secondary p-4 transition hover:border-accent-blue hover:bg-surface-elevated">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{formatLessonNumber(l.id) ? `Aula ${formatLessonNumber(l.id)}` : "Aula"}</p>
                      <p className="mt-1 font-medium text-text-primary">{l.title}</p>
                      <p className="mt-1 text-sm text-text-secondary">{l.objective}</p>
                      {l.topics && l.topics.length > 0 && (
                        <p className="mt-2 text-xs text-text-secondary"><span className="font-medium text-text-primary">Assuntos:</span> {l.topics.join("; ")}.</p>
                      )}
                      <p className="mt-2 text-xs text-text-muted">Etapas: Aprender, Compreender, Recordar, Praticar, Aplicar, Demonstrar.</p>
                    </div>
                    <span className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-medium text-text-secondary">{st}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      ))}

      <p className="text-sm text-text-muted"><Link href="/formacao" className="text-accent-blue hover:underline">← Voltar para Minha formação</Link></p>
    </div>
  );
}
