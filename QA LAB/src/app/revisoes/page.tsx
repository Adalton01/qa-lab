"use client";

import { useEffect, useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { useProgress } from "@/lib/persistence/client";
import { completeReview } from "@/lib/progress/actions";
import { formatLessonReference } from "@/lib/formatters/labels";

export default function RevisoesPage() {
  const { state, update } = useProgress();
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [now, setNow] = useState<number>(0);

  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
  }, []);

  const pending = state.reviews.filter((r) => r.status !== "concluida" && (now === 0 || new Date(r.nextReviewAt).getTime() <= now + 30 * 86400000))
    .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt));
  const done = state.reviews.filter((r) => r.status === "concluida");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Revisões</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Revisões pendentes</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          Recuperação ativa (Active Recall) e repetição espaçada (Spaced Repetition). Erros antecipam revisões; domínio consistente amplia intervalos.
        </p>
      </header>

      <Card>
        <CardTitle>Itens para revisar</CardTitle>
        <CardDescription>Cada item apresenta conceito, origem, motivo, pergunta e registro de desempenho.</CardDescription>
        <div className="mt-4 space-y-4">
          {pending.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border-subtle bg-bg-secondary p-4">
              <p className="text-sm font-medium text-text-primary">Nenhuma revisão pendente</p>
              <p className="mt-1 text-sm text-text-muted">As revisões são geradas a partir das suas tentativas e dificuldades identificadas.</p>
            </div>
          ) : pending.map((r) => (
            <div key={r.id} className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Conceito</p>
              <p className="mt-1 font-medium text-text-primary">{r.concept}</p>
              <p className="mt-1 text-sm text-text-secondary"><span className="font-medium text-text-primary">Conteúdo de referência:</span> {r.lessonId ? formatLessonReference(r.moduleId ?? undefined, r.lessonId) : r.moduleId != null ? `Módulo ${r.moduleId}` : "Atividade"}</p>
              <p className="mt-1 text-sm text-text-secondary"><span className="font-medium text-text-primary">Motivo:</span> {r.reason}</p>
              <p className="mt-2 text-sm text-text-primary"><span className="font-medium">Pergunta:</span> {r.question}</p>
              <p className="mt-1 text-sm text-text-muted">Próxima revisão: {new Date(r.nextReviewAt).toLocaleString("pt-BR")} · Intervalo atual: {r.intervalDays} dia(s) · Tentativas: {r.history.length}</p>
              <textarea value={responses[r.id] || ""} onChange={(e) => setResponses((p) => ({ ...p, [r.id]: e.target.value }))} rows={4} className="mt-3 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-base text-text-primary" placeholder="Responda sem consultar a explicação anterior (Active Recall)." aria-label={`Resposta para a revisão: ${r.concept}`} />
              <div className="mt-2 flex items-center gap-3">
                <button type="button" className="rounded-lg bg-accent-blue-action px-4 py-2 text-sm font-medium text-white hover:opacity-90" onClick={() => {
                  const text = (responses[r.id] || "").trim();
                  if (!text) { setMsg((p) => ({ ...p, [r.id]: "Escreva sua resposta antes de enviar." })); return; }
                  update((prev) => completeReview(prev, r.id, text));
                  setResponses((p) => ({ ...p, [r.id]: "" }));
                  setMsg((p) => ({ ...p, [r.id]: "Revisão registrada. O intervalo foi ajustado conforme seu desempenho." }));
                }}>Registrar revisão</button>
                {msg[r.id] && <span className="text-sm text-accent-blue" role="status" aria-live="polite">{msg[r.id]}</span>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>Histórico de revisões concluídas</CardTitle>
        <CardDescription>Itens com domínio consistente no momento.</CardDescription>
        {done.length ? (
          <ul className="mt-3 space-y-2 text-sm text-text-secondary">
            {done.slice(0, 10).map((r) => <li key={r.id}>{r.concept} — última revisão: {r.history[r.history.length - 1] ? new Date(r.history[r.history.length - 1].at).toLocaleString("pt-BR") : "—"} ({r.history[r.history.length - 1]?.outcome})</li>)}
          </ul>
        ) : <p className="mt-3 text-sm text-text-muted">Nenhuma revisão concluída ainda.</p>}
      </Card>
    </div>
  );
}
