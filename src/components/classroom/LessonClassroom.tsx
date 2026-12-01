"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { getGlossaryTerm } from "@/content/glossary";
import { getReferencePeopleByIds } from "@/content/referencePeople";
import { formatLessonLabel } from "@/lib/formatters/labels";
import { useProgress } from "@/lib/persistence/client";
import { JsSandbox } from "./JsSandbox";
import { getLessonProgress, submitActivityAttempt, visitStage } from "@/lib/progress/actions";
import type { BaseActivity, Lesson, LessonStageId } from "@/types";

const STAGE_META: Record<LessonStageId, { label: string; color: string }> = {
  aprender: { label: "Aprender", color: "text-accent-blue" },
  compreender: { label: "Compreender", color: "text-accent-blue" },
  recordar: { label: "Recordar", color: "text-accent-orange" },
  praticar: { label: "Praticar", color: "text-accent-green" },
  aplicar: { label: "Aplicar", color: "text-accent-green" },
  demonstrar: { label: "Demonstrar", color: "text-accent-green" },
};

const STAGE_GUIDANCE: Record<LessonStageId, { title: string; description: string }> = {
  aprender: {
    title: "Etapa de estudo — sem atividade avaliativa",
    description: "Leia os conceitos, exemplos e referências. Nesta etapa não há campo de resposta nem envio de evidência.",
  },
  compreender: {
    title: "Etapa de compreensão",
    description: "Conecte o conteúdo a exemplos práticos e responda à atividade para registrar sua tentativa.",
  },
  recordar: {
    title: "Recuperação ativa",
    description: "Recupere o conteúdo com suas próprias palavras antes de consultar as respostas prontas.",
  },
  praticar: {
    title: "Prática guiada",
    description: "Aplique o assunto em um cenário e registre sua análise para receber feedback.",
  },
  aplicar: {
    title: "Aplicação contextual",
    description: "Produza uma decisão ou artefato fundamentado conforme os critérios da atividade.",
  },
  demonstrar: {
    title: "Demonstração de competência",
    description: "Apresente evidências coerentes com o enunciado da atividade e os critérios da rubrica.",
  },
};

function renderBlock(block: Lesson["stages"][LessonStageId]["contentBlocks"][number], idx: number) {
  switch (block.type) {
    case "heading":
      return <h3 key={idx} className="text-lg font-semibold text-text-primary">{block.text}</h3>;
    case "paragraph":
      return <p key={idx} className="text-sm leading-6 text-text-secondary">{block.text}</p>;
    case "list":
      return <ul key={idx} className="list-disc space-y-1 pl-5 text-sm text-text-secondary">{block.items.map((i) => <li key={i}>{i}</li>)}</ul>;
    case "callout": {
      const toneClass =
        block.tone === "warning"
          ? "border-accent-orange/40 bg-accent-orange-soft"
          : block.tone === "success"
            ? "border-accent-green/40 bg-accent-green-soft"
            : block.tone === "danger"
              ? "border-accent-red/40 bg-accent-red-soft"
              : "border-accent-blue/40 bg-accent-blue-soft";
      return (
        <div key={idx} className={`rounded-xl border p-4 ${toneClass}`}>
          <p className="font-medium text-text-primary">{block.title}</p>
          <p className="mt-1 text-sm leading-6 text-text-secondary whitespace-pre-wrap">{block.text}</p>
        </div>
      );
    }
    case "example":
      return (
        <div key={idx} className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
          <p className="font-medium text-text-primary">{block.title}</p>
          <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
            {block.everyday && <div><dt className="text-text-muted">Cotidiano</dt><dd className="text-text-secondary">{block.everyday}</dd></div>}
            {block.technical && <div><dt className="text-text-muted">Técnico</dt><dd className="text-text-secondary">{block.technical}</dd></div>}
            {block.qa && <div><dt className="text-text-muted">Rotina de QA</dt><dd className="text-text-secondary">{block.qa}</dd></div>}
            {block.ecommerce && <div><dt className="text-text-muted">E-commerce fictício</dt><dd className="text-text-secondary">{block.ecommerce}</dd></div>}
          </dl>
        </div>
      );
    case "terms":
      return (
        <div key={idx} className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
          <p className="font-medium text-text-primary">Termos técnicos relacionados</p>
          <ul className="mt-2 space-y-2 text-sm">
            {block.termIds.map((id) => {
              const t = getGlossaryTerm(id);
              if (!t) return <li key={id} className="text-text-muted">{id} — consulte o glossário.</li>;
              return (
                <li key={id} className="text-text-secondary">
                  <span className="font-medium text-text-primary">{t.term}</span> — <span className="text-accent-blue">{t.translation}</span>: {t.definition}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-text-muted">Consulte o glossário para explicação completa, exemplos e contexto em QA/e-commerce.</p>
        </div>
      );
    case "code": {
      const lang = (block.language || "").toLowerCase();
      const isJs = lang === "javascript" || lang === "js";
      const externalTool = /@playwright\/test|from ['"]k6|k6\/http|from ['"]supertest|from ['"]chai|from ['"]mocha|require\(['"]supertest|require\(['"]chai|require\(['"]k6/.test(block.code);
      const nodeApi = /\bprocess\.|\bfs\.|\bpath\.|\brequire\(|from ['"]node:|^\s*import\s.+\sfrom\s+['"]|^\s*export\s+/m.test(block.code);
      return (
        <div key={idx} className="rounded-xl border border-border-subtle bg-bg-primary p-4">
          {block.caption && <p className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted">{block.caption}</p>}
          <pre className="overflow-x-auto text-sm leading-6 text-text-primary"><code>{block.code}</code></pre>
          {block.language && <p className="mt-2 text-xs text-text-muted">Linguagem: {block.language}</p>}
          {isJs && !externalTool && !nodeApi && <JsSandbox initialCode={block.code} />}
          {isJs && (externalTool || nodeApi) && (
            <div className="mt-3 rounded-lg border border-status-warning/40 bg-status-warning/10 p-3 text-sm text-text-secondary">
              <p className="font-medium text-text-primary">Execução externa</p>
              <p className="mt-1">Este exemplo depende de ambiente/ferramenta externa (Node.js, Playwright, Mocha/Chai/Supertest ou k6) e não é executado no sandbox do navegador. Copie o código, execute no ambiente indicado na aula e registre a evidência (comando, saída, print ou relatório) no seu portfólio.</p>
            </div>
          )}
        </div>
      );
    }
    default:
      return null;
  }
}

function ActivityCard({ lesson, stageId, activity, route }: { lesson: Lesson; stageId: LessonStageId; activity: BaseActivity; route: string }) {
  const { state, update } = useProgress();
  const lp = getLessonProgress(state, lesson);
  const last = [...lp.attempts].reverse().find((a) => a.activityId === activity.id);
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const onSubmit = () => {
    if (!text.trim()) {
      setMessage("Escreva sua resposta antes de enviar. Não há gabarito antes da tentativa.");
      return;
    }
    update((prev) => submitActivityAttempt(prev, lesson, stageId, activity, text, route));
    setMessage("Tentativa registrada. Veja o feedback abaixo.");
    setText("");
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{activity.type}</p>
      <p className="mt-1 font-medium text-text-primary">{activity.title}</p>
      <p className="mt-2 text-sm text-text-secondary whitespace-pre-wrap">{activity.prompt}</p>
      {activity.rubric.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-medium text-text-primary">Critérios de avaliação (rubrica)</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-text-secondary">
            {activity.rubric.map((r) => <li key={r.id}><span className="font-medium text-text-primary">{r.title} ({r.dimension}):</span> {r.description}</li>)}
          </ul>
        </div>
      )}
      <label className="mt-4 block text-sm font-medium text-text-primary" htmlFor={`resp-${activity.id}`}>Sua resposta</label>
      <textarea id={`resp-${activity.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={6} className="mt-2 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-text-primary placeholder:text-text-muted" placeholder="Descreva sua análise, justificativa e evidências. Tente antes de buscar respostas prontas." />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onSubmit} className="rounded-lg bg-accent-blue-action px-4 py-2 text-sm font-medium text-white hover:opacity-90">Enviar tentativa</button>
        {last && <span className="text-xs text-text-muted">Última tentativa: {new Date(last.submittedAt).toLocaleString("pt-BR")} — {last.feedback?.outcome ?? last.status}</span>}
      </div>
      {message && <p className="mt-2 text-sm text-accent-blue" role="status" aria-live="polite">{message}</p>}
      {last?.feedback && (
        <div className="mt-4 rounded-xl border border-border-subtle bg-surface p-4">
          <p className="font-medium text-text-primary">Feedback da tentativa</p>
          <p className="mt-1 text-sm text-text-secondary">{last.feedback.summary}</p>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div><p className="font-medium text-accent-green">O que está correto</p><ul className="mt-1 list-disc pl-5 text-text-secondary">{last.feedback.correctPoints.length ? last.feedback.correctPoints.map((p, i) => <li key={i}>{p}</li>) : <li>Nenhum ponto correto identificado automaticamente; revise com o objetivo da atividade.</li>}</ul></div>
            {(() => {
              // A seção de deficiências só existe quando há critérios não atendidos
              // ou parcialmente atendidos. Resposta correta não recebe crítica fictícia
              // nem mensagem de estado vazio (Regra 1 da especificação pedagógica).
              const deficiencies = [...last.feedback.incorrectPoints, ...last.feedback.missingPoints];
              if (deficiencies.length === 0) return null;
              return (
                <div>
                  <p className="font-medium text-accent-red">O que está incorreto/incompleto</p>
                  <ul className="mt-1 list-disc pl-5 text-text-secondary">
                    {deficiencies.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                </div>
              );
            })()}
          </div>
          {last.feedback.observations && last.feedback.observations.length > 0 && (
            <div className="mt-3 rounded-lg border border-border-subtle bg-bg-secondary p-3 text-sm">
              <p className="font-medium text-text-primary">Observações</p>
              <ul className="mt-1 list-disc pl-5 text-text-secondary">{last.feedback.observations.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          )}
          <p className="mt-3 text-sm text-text-secondary"><span className="font-medium text-text-primary">Por que isso importa:</span> {last.feedback.whyItMatters}</p>
          <p className="mt-2 text-sm font-medium text-text-primary">Como melhorar</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-text-secondary">{last.feedback.howToImprove.map((p, i) => <li key={i}>{p}</li>)}</ul>
          <p className="mt-2 text-sm text-text-muted">Conceitos para revisar: {last.feedback.reviewConcepts.join(", ")}. Resultado: <span className="font-medium text-text-primary">{last.feedback.outcome}</span>.</p>
        </div>
      )}
    </div>
  );
}

export function LessonClassroom({ moduleId, moduleTitle, lesson }: { moduleId: number; moduleTitle: string; lesson: Lesson }) {
  const { state, ready, update } = useProgress();
  const route = `/formacao/${moduleId}/${lesson.id}`;
  const lp = getLessonProgress(state, lesson);
  const [activeStage, setActiveStage] = useState<LessonStageId>("aprender");
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    if (!ready || synced) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveStage(lp.currentStageId || "aprender");
    setSynced(true);
  }, [ready, synced, lp.currentStageId]);

  const navigateToStage = (stageId: LessonStageId) => {
    setActiveStage(stageId);
    if (ready) {
      update((prev) => visitStage(prev, lesson, stageId, route));
    }
  };

  const stage = lesson.stages[activeStage];
  const completed = new Set(lp.completedStageIds);
  const visited = new Set(lp.visitedStageIds);

  const stageIndex = lesson.stageOrder.indexOf(activeStage);
  const progressPct = Math.round((lp.completedStageIds.length / lesson.stageOrder.length) * 100);

  const refCategory = (source: string) => {
    switch (source) {
      case "ISTQB_CTFL": return "Conteúdo fundamentado no ISTQB/CTFL";
      case "DOCUMENTACAO_OFICIAL": return "Documentação oficial de ferramenta/norma";
      case "MENTORIA_CONFIRMADA": return "Conteúdo efetivamente estudado na Mentoria Testes & Qualidade de Software (confirmado)";
      case "OUTRA": return "Autor/livro/material técnico reconhecido";
      default: return "Conhecimento técnico complementar / boas práticas de QA";
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <p className="text-sm font-medium text-accent-blue">Módulo {moduleId} — {moduleTitle}</p>
        <CardTitle className="mt-1 text-xl">{formatLessonLabel(lesson.id)}</CardTitle>
        <CardDescription>{lesson.objective}</CardDescription>
        <div className="mt-4 flex flex-wrap gap-2">
          {lesson.stageOrder.map((sid) => {
            const meta = STAGE_META[sid];
            const isActive = sid === activeStage;
            const isDone = completed.has(sid);
            return (
              <button key={sid} type="button" onClick={() => navigateToStage(sid)} className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${isActive ? "border-accent-blue bg-accent-blue-soft text-text-primary" : "border-border-strong bg-bg-secondary text-text-secondary hover:bg-surface-elevated"}`} aria-current={isActive ? "step" : undefined}>
                <span className={meta.color}>{meta.label}</span>{isDone ? " ✓" : visited.has(sid) ? " •" : ""}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-text-muted">Progresso da aula: {lp.completedStageIds.length}/{lesson.stageOrder.length} etapas com atividade concluída ({progressPct}%). Etapas visitadas são registradas separadamente de competências demonstradas.</p>
      </Card>

      <Card>
        <CardTitle>Antes de começar esta aula</CardTitle>
        <CardDescription>Entenda o assunto, os conceitos, as referências e o que se espera demonstrar.</CardDescription>
        <div className="mt-4 grid gap-4 text-sm lg:grid-cols-2">
          <div>
            <p className="font-medium text-text-primary">O que será aprendido nesta aula</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-text-secondary">
              {(lesson.topics && lesson.topics.length ? lesson.topics : [lesson.objective]).map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
          <div>
            <p className="font-medium text-text-primary">Conceitos e termos necessários</p>
            <p className="mt-1 text-text-secondary">Os conceitos são apresentados progressivamente nas etapas (Aprender/Compreender) com explicação em português, exemplos cotidianos, aplicação em QA e no e-commerce fictício. Termos técnicos em inglês aparecem com tradução/explicação contextual e podem ser consultados no glossário.</p>
          </div>
          <div>
            <p className="font-medium text-text-primary">Aplicação profissional e prática</p>
            <p className="mt-1 text-text-secondary">Você praticará com exercícios, situações guiadas e produção de evidências nas etapas Praticar, Aplicar e Demonstrar, conectando teoria à rotina de QA e ao e-commerce fictício.</p>
          </div>
          <div>
            <p className="font-medium text-text-primary">Resultado esperado</p>
            <p className="mt-1 text-text-secondary">{lesson.expectedOutcome ?? "Demonstrar compreensão e aplicar o conteúdo com evidência avaliada conforme os critérios."}</p>
          </div>
        </div>
        <div className="mt-4">
          <p className="font-medium text-text-primary">Referências utilizadas nesta aula</p>
          <ul className="mt-2 space-y-2 text-sm text-text-secondary">
            {lesson.references.length ? lesson.references.map((r, i) => {
              const people = getReferencePeopleByIds(r.personIds ?? []);
              return (
                <li key={`${r.label}-${i}`} className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
                  <p className="font-medium text-text-primary">{r.label}{r.version ? ` (${r.version})` : ""}</p>
                  <p className="text-xs text-accent-blue">{refCategory(r.source)}</p>
                  {(r.authors?.length || r.publisher || r.year || r.edition) && (
                    <p className="mt-1 text-xs text-text-muted">
                      {[r.authors?.length ? r.authors.join(", ") : null, r.publisher, r.year, r.edition].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {r.detail && <p className="mt-1">{r.detail}</p>}
                  {r.section && <p className="mt-1 text-xs text-text-muted">Seção/escopo: {r.section}</p>}
                  {r.url && <p className="mt-1"><a href={r.url} target="_blank" rel="noreferrer" className="text-accent-blue underline">Acessar fonte</a></p>}
                  {people.length > 0 && (
                    <div className="mt-2 rounded-md border border-accent-purple/20 bg-accent-purple-soft p-2">
                      <p className="text-xs font-semibold text-text-primary">Conexão com Pessoas de Referência</p>
                      {people.map((person) => (
                        <div key={person.id} className="mt-1 text-xs text-text-secondary">
                          <Link href="/formacao/referencias" className="font-medium text-accent-purple underline underline-offset-2">{person.name}</Link>
                          <span> — {person.keyConcepts.slice(0, 2).map((kc) => `${kc.concept}: ${kc.qaLabApplication}`).join(" | ")}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              );
            }) : <li className="text-text-muted">Referências específicas desta aula serão apresentadas conforme o conteúdo (ver referências do módulo e documentação indicada nas atividades).</li>}
          </ul>
          <p className="mt-2 text-xs text-text-muted">Referências são apresentadas de forma contextualizada e categorizada. Quando houver pessoa de referência associada, a conexão indica como o conceito fundamenta a prática no QA LAB. Conteúdos da mentoria só são atribuídos quando confirmados.</p>
        </div>
      </Card>

      <Card>
        <p className={`text-sm font-semibold ${STAGE_META[activeStage].color}`}>{STAGE_META[activeStage].label}</p>
        <CardTitle className="mt-1">{stage.title}</CardTitle>
        <CardDescription>{stage.objective}</CardDescription>
        <div className="mt-4 rounded-lg border border-border-subtle bg-bg-secondary p-3">
          <p className="text-sm font-semibold text-text-primary">{STAGE_GUIDANCE[activeStage].title}</p>
          <p className="mt-1 text-sm text-text-secondary">{STAGE_GUIDANCE[activeStage].description}</p>
        </div>
        <div className="mt-4 space-y-4">
          {stage.contentBlocks.map((b, i) => renderBlock(b, i))}
        </div>
      </Card>

      {stage.activities.length > 0 && (
        <Card>
          <CardTitle>Atividades — {stage.title}</CardTitle>
          <CardDescription>Responda para registrar tentativa e receber feedback. Não há resposta-modelo antes da tentativa.</CardDescription>
          <div className="mt-4 space-y-4">
            {stage.activities.map((a) => (
              <ActivityCard key={a.id} lesson={lesson} stageId={activeStage} activity={a} route={route} />
            ))}
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => stageIndex > 0 && navigateToStage(lesson.stageOrder[stageIndex - 1])} disabled={stageIndex <= 0} className="min-h-11 rounded-lg border border-border-strong bg-surface px-5 py-3 text-sm font-semibold text-text-primary hover:bg-surface-elevated disabled:opacity-40">Etapa anterior</button>
        <button type="button" onClick={() => stageIndex < lesson.stageOrder.length - 1 && navigateToStage(lesson.stageOrder[stageIndex + 1])} disabled={stageIndex >= lesson.stageOrder.length - 1} className="min-h-11 rounded-lg bg-accent-blue-action px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-40">Próxima etapa</button>
      </div>
    </div>
  );
}
