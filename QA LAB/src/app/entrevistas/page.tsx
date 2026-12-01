"use client";

import { useMemo, useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { useProgress } from "@/lib/persistence/client";
import { recordDeliverable } from "@/lib/progress/actions";

type Question = { id: string; area: string; prompt: string; focus: string };

const QUESTIONS: Question[] = [
  { id: "rec-1", area: "Entrevista com recrutador", prompt: "Conte sobre você e por que deseja atuar como QA. Como sua trajetória anterior contribui para a área?", focus: "Clareza, motivação e comunicação profissional." },
  { id: "tec-1", area: "Entrevista técnica", prompt: "Qual a diferença entre teste de confirmação (reteste) e teste de regressão? Dê um exemplo prático no contexto de um e-commerce.", focus: "Precisão técnica e capacidade de exemplificação." },
  { id: "tec-2", area: "Entrevista técnica", prompt: "Você encontrou um comportamento inconsistente no checkout que ocorre apenas com cupom e pagamento em dinheiro. Como investigaria e reportaria?", focus: "Raciocínio, evidências e qualidade do reporte." },
  { id: "comp-1", area: "Entrevista comportamental", prompt: "Descreva uma situação em que houve divergência com um desenvolvedor sobre um defeito. Como você agiu e qual foi o resultado?", focus: "Colaboração, comunicação e responsabilidade profissional." },
  { id: "lead-1", area: "Simulação com líder técnico", prompt: "Com prazo curto para release, como você priorizaria testes de uma mudança na regra de frete e cupons? Justifique.", focus: "Priorização por risco, fundamentação e trade-offs." },
  { id: "chal-1", area: "Desafios práticos", prompt: "A regra diz: 'cliente VIP tem frete grátis' e 'pagamento em dinheiro dá 10% de desconto'. Liste cenários de teste importantes, riscos e evidências necessárias.", focus: "Análise, cobertura e pensamento crítico." },
];

const CRITERIA = [
  "Precisão técnica",
  "Clareza",
  "Fundamentação",
  "Capacidade de exemplificação",
  "Comunicação",
  "Responsabilidade profissional",
];

const AREAS = Array.from(new Set(QUESTIONS.map((q) => q.area)));

export default function EntrevistasPage() {
  const { state, update } = useProgress();
  const [selected, setSelected] = useState(QUESTIONS[0].id);
  const [response, setResponse] = useState("");
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const question = useMemo(() => QUESTIONS.find((q) => q.id === selected) ?? QUESTIONS[0], [selected]);
  const answers = state.attempts.filter((a) => a.interviewId);

  function submit() {
    if (!response.trim()) return;
    const prompt = `[${question.area}] ${question.prompt}\nFoco: ${question.focus}`;
    let feedbackSummary = "";
    update((s) => {
      const { next, feedback } = recordDeliverable(s, {
        title: `Entrevista: ${question.area}`,
        type: "Entrevista simulada",
        prompt,
        content: response,
        interviewId: question.id,
        route: "/entrevistas",
        competencyIds: [],
      });
      feedbackSummary = `Resposta registrada e avaliada (${feedback.outcome}). ${feedback.summary}`;
      return next;
    });
    setLastFeedback(feedbackSummary);
    setResponse("");
  }

  const lastAttempt = [...answers].reverse().find((a) => a.interviewId === question.id);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Entrevistas</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Preparação para processos seletivos</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          Responda com suas próprias palavras e receba avaliação e feedback. O sistema não apresenta respostas prontas antes da sua tentativa.
          Respostas com resultado satisfatório geram evidências no portfólio.
        </p>
      </header>

      <Card>
        <CardTitle>Áreas de prática</CardTitle>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs">
          {AREAS.map((a) => <li key={a} className="rounded-md border border-border-subtle bg-bg-secondary px-2 py-1 text-text-secondary">{a}</li>)}
        </ul>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardTitle>Perguntas</CardTitle>
          <CardDescription>Selecione uma pergunta para responder individualmente.</CardDescription>
          <ul className="mt-4 space-y-2">
            {QUESTIONS.map((q) => (
              <li key={q.id}>
                <button type="button" onClick={() => { setSelected(q.id); setLastFeedback(null); }} className={`w-full rounded-lg border p-3 text-left ${q.id === selected ? "border-accent-blue bg-bg-secondary" : "border-border-strong hover:bg-bg-secondary"}`}>
                  <p className="text-xs text-text-muted">{q.area}</p>
                  <p className="mt-1 text-sm text-text-primary">{q.prompt}</p>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardTitle>{question.area}</CardTitle>
            <CardDescription>Foco: {question.focus}</CardDescription>
            <p className="mt-4 text-sm text-text-primary">{question.prompt}</p>
            <textarea
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              rows={8}
              className="mt-4 w-full rounded-md border border-border-strong bg-bg-secondary p-3 text-sm text-text-primary"
              placeholder="Escreva sua resposta com suas próprias palavras..."
            />
            <button type="button" onClick={submit} className="mt-3 rounded-md bg-accent-blue-action px-4 py-2 text-sm font-medium text-white hover:opacity-90">Enviar resposta para avaliação</button>
            {lastFeedback && <p className="mt-2 text-sm text-accent-green">{lastFeedback}</p>}
          </Card>

          {lastAttempt?.feedback && (
            <Card>
              <CardTitle>Feedback da última tentativa nesta pergunta</CardTitle>
              <p className="mt-2 text-sm text-text-secondary">Resultado: <span className="font-medium text-text-primary">{lastAttempt.feedback.outcome}</span></p>
              <p className="mt-2 text-sm text-text-secondary">{lastAttempt.feedback.summary}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
                <div><p className="font-medium text-accent-green">Pontos corretos/fortes</p><ul className="mt-1 list-disc pl-5 text-text-secondary">{lastAttempt.feedback.correctPoints.length ? lastAttempt.feedback.correctPoints.map((s,i)=><li key={i}>{s}</li>) : <li>Nenhum ponto destacado automaticamente.</li>}</ul></div>
                <div><p className="font-medium text-accent-orange">Pontos a melhorar</p><ul className="mt-1 list-disc pl-5 text-text-secondary">{[...lastAttempt.feedback.incorrectPoints, ...lastAttempt.feedback.missingPoints].length ? [...lastAttempt.feedback.incorrectPoints, ...lastAttempt.feedback.missingPoints].map((s,i)=><li key={i}>{s}</li>) : <li>Sem lacunas críticas destacadas automaticamente.</li>}</ul></div>
              </div>
              <p className="mt-3 text-sm text-text-secondary"><span className="font-medium text-accent-blue">Como melhorar:</span> {lastAttempt.feedback.howToImprove.join(" ")}</p>
              <p className="mt-2 text-sm text-text-secondary"><span className="font-medium text-text-primary">Por que importa:</span> {lastAttempt.feedback.whyItMatters}</p>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardTitle>Critérios de avaliação das respostas</CardTitle>
        <CardDescription>Feedback fundamentado para apoiar sua evolução.</CardDescription>
        <ul className="mt-4 grid gap-2 text-sm text-text-secondary sm:grid-cols-2 lg:grid-cols-3">
          {CRITERIA.map((c) => (
            <li key={c} className="rounded-md border border-border-subtle bg-bg-secondary px-3 py-2">{c}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardTitle>Histórico de respostas</CardTitle>
        <CardDescription>{answers.length} tentativa(s) de entrevista registrada(s).</CardDescription>
        {answers.length === 0 ? <p className="mt-3 text-sm text-text-muted">Nenhuma resposta enviada ainda.</p> : (
          <ul className="mt-3 space-y-2 text-sm text-text-secondary">
            {[...answers].reverse().slice(0, 8).map((a) => (
              <li key={a.id} className="rounded-md border border-border-subtle bg-bg-secondary px-3 py-2">{new Date(a.submittedAt).toLocaleString("pt-BR")} · {a.feedback?.outcome ?? "registrado"} · {QUESTIONS.find((q) => q.id === a.interviewId)?.area ?? "Entrevista simulada"}</li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
