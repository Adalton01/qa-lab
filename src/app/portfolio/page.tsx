"use client";

import { useMemo, useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { formatDisplayTitle, formatLabLabel, formatLessonReference, formatSprintLabel } from "@/lib/formatters/labels";
import { useProgress } from "@/lib/persistence/client";
import { recordExternalEvidence } from "@/lib/progress/actions";

type EvidenceForm = {
  title: string;
  type: string;
  artifact: string;
  competencyDemonstrated: string;
  problemContext: string;
  toolEnvironment: string;
  commandExecuted: string;
  executionResult: string;
  evidenceReference: string;
  validationMethod: string;
  validationStatus: "execucao_informada" | "aguardando_revisao" | "executada_verificada";
};

const emptyForm: EvidenceForm = {
  title: "",
  type: "Evidência externa",
  artifact: "",
  competencyDemonstrated: "",
  problemContext: "",
  toolEnvironment: "",
  commandExecuted: "",
  executionResult: "",
  evidenceReference: "",
  validationMethod: "",
  validationStatus: "execucao_informada",
};

export default function PortfolioPage() {
  const { state, ready, update } = useProgress();
  const [filter, setFilter] = useState<"todos" | "modulo" | "sprint" | "laboratorio" | "entrevista">("todos");
  const [form, setForm] = useState<EvidenceForm>(emptyForm);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const exportItem = (id: string) => {
    const ev = state.portfolio.find((e) => e.id === id);
    if (!ev) return;
    const blob = new Blob([JSON.stringify(ev, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ev.title.replace(/[^a-zA-Z0-9-_]+/g, "_").slice(0, 60)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusLabel = (status?: string) => {
    switch (status) {
      case "resposta_registrada":
      case "respondida":
        return "Resposta registrada";
      case "avaliada_heuristica":
        return "Avaliação heurística (não é execução real)";
      case "execucao_informada":
        return "Execução informada pelo aluno (não validada automaticamente)";
      case "aguardando_revisao":
        return "Evidência aguardando revisão";
      case "executada_validada":
      case "executada_verificada":
        return "Execução efetivamente verificada (conforme evidência informada)";
      default:
        return "Evidência registrada";
    }
  };

  const submitExternalEvidence = () => {
    setFormMessage(null);
    const result = recordExternalEvidence(state, { ...form, route: "/portfolio" });
    if (result.error) {
      setFormMessage(result.error);
      return;
    }
    update(() => result.next);
    setFormMessage("Evidência registrada no portfólio. Revise os campos e a evidência anexada/referenciada.");
    setForm(emptyForm);
  };

  const items = useMemo(() => {
    return state.portfolio.filter((ev) => {
      if (filter === "todos") return true;
      if (filter === "modulo") return ev.moduleId != null || !!ev.lessonId;
      if (filter === "sprint") return !!ev.sprintId;
      if (filter === "laboratorio") return !!ev.labId;
      if (filter === "entrevista") return ev.type.toLowerCase().includes("entrevista");
      return true;
    });
  }, [state.portfolio, filter]);

  const byModule = useMemo(() => {
    const map = new Map<string, number>();
    for (const ev of state.portfolio) {
      if (ev.moduleId != null) map.set(`Módulo ${ev.moduleId}`, (map.get(`Módulo ${ev.moduleId}`) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [state.portfolio]);
  const bySprint = useMemo(() => {
    const map = new Map<string, number>();
    for (const ev of state.portfolio) {
      if (ev.sprintId) map.set(ev.sprintId, (map.get(ev.sprintId) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [state.portfolio]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Meu portfólio</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Evidências profissionais produzidas por você</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          Evidências vinculadas a módulo, aula, competência, laboratório ou sprint, com data, critérios e resultado. O portfólio diferencia: <span className="font-medium text-text-primary">atividades respondidas</span> (tentativas registradas nas aulas/labs), <span className="font-medium text-text-primary">exercícios concluídos</span> (progresso por etapa) e <span className="font-medium text-text-primary">evidências registradas</span> (entregas com avaliação satisfatória). Quando indicado, a validação é heurística; artefatos que exigem execução externa devem ser validados fora do QA LAB e descritos com evidência.
        </p>
      </header>

      <Card>
        <CardTitle>Organização</CardTitle>
        <CardDescription>Visão por competência/módulo/laboratório/sprint (conforme registros disponíveis).</CardDescription>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="font-medium text-text-primary">Por módulo</p>
            {byModule.length ? <ul className="mt-1 text-text-secondary">{byModule.map(([k,v]) => <li key={k}>{k}: {v}</li>)}</ul> : <p className="mt-1 text-text-muted">Sem evidências por módulo.</p>}
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="font-medium text-text-primary">Por sprint</p>
            {bySprint.length ? <ul className="mt-1 text-text-secondary">{bySprint.map(([k,v]) => <li key={k}>{formatSprintLabel(k)}: {v}</li>)}</ul> : <p className="mt-1 text-text-muted">Sem evidências por sprint.</p>}
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="font-medium text-text-primary">Total</p>
            <p className="mt-1 text-text-secondary">{state.portfolio.length} evidência(s) registrada(s).</p>
            <p className="mt-1 text-text-muted">Formatos: visualização e exportação individual (JSON) com conteúdo e critérios.</p>
          </div>
        </div>
      </Card>

      <Card>
        <CardTitle>Registrar evidência externa</CardTitle>
        <CardDescription>
          Registre artefatos produzidos fora do QA LAB (scripts, relatórios, prints, repositórios, execuções). O registro não executa nem valida automaticamente nada; informe evidência e método de validação com honestidade.
        </CardDescription>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-text-secondary">Título<input className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label className="text-sm text-text-secondary">Tipo<input className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} /></label>
          <label className="text-sm text-text-secondary sm:col-span-2">Artefato produzido<input className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.artifact} onChange={(e) => setForm({ ...form, artifact: e.target.value })} /></label>
          <label className="text-sm text-text-secondary sm:col-span-2">Competência demonstrada<input className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.competencyDemonstrated} onChange={(e) => setForm({ ...form, competencyDemonstrated: e.target.value })} /></label>
          <label className="text-sm text-text-secondary sm:col-span-2">Problema/cenário testado<textarea className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" rows={2} value={form.problemContext} onChange={(e) => setForm({ ...form, problemContext: e.target.value })} /></label>
          <label className="text-sm text-text-secondary">Ferramenta/ambiente<input className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.toolEnvironment} onChange={(e) => setForm({ ...form, toolEnvironment: e.target.value })} /></label>
          <label className="text-sm text-text-secondary">Comando executado<input className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.commandExecuted} onChange={(e) => setForm({ ...form, commandExecuted: e.target.value })} /></label>
          <label className="text-sm text-text-secondary sm:col-span-2">Resultado obtido<textarea className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" rows={2} value={form.executionResult} onChange={(e) => setForm({ ...form, executionResult: e.target.value })} /></label>
          <label className="text-sm text-text-secondary sm:col-span-2">Evidência anexada/referenciada<input className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.evidenceReference} onChange={(e) => setForm({ ...form, evidenceReference: e.target.value })} placeholder="Ex.: caminho local, link do repo, print, log, relatório" /></label>
          <label className="text-sm text-text-secondary sm:col-span-2">Método de validação<textarea className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" rows={2} value={form.validationMethod} onChange={(e) => setForm({ ...form, validationMethod: e.target.value })} placeholder="Como você conferiu: teste executado, revisão manual, comparação com esperado, etc." /></label>
          <label className="text-sm text-text-secondary sm:col-span-2">Status de validação
            <select className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-text-primary" value={form.validationStatus} onChange={(e) => setForm({ ...form, validationStatus: e.target.value as EvidenceForm["validationStatus"] })}>
              <option value="execucao_informada">Execução informada (não validada automaticamente)</option>
              <option value="aguardando_revisao">Evidência aguardando revisão</option>
              <option value="executada_verificada">Execução efetivamente verificada (com evidência informada)</option>
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={submitExternalEvidence} className="rounded-lg border border-accent-blue bg-accent-blue-soft px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-elevated">Registrar evidência</button>
          {formMessage && <p className="text-sm text-text-secondary">{formMessage}</p>}
        </div>
        <p className="mt-3 text-xs text-text-muted">Atenção: &quot;Executada e verificada&quot; só deve ser usada quando houver comando, resultado, evidência e método de validação informados. O QA LAB não executa nem certifica automaticamente ferramentas externas.</p>
      </Card>

      <Card>
        <CardTitle>Minhas evidências</CardTitle>
        <CardDescription>Filtre e exporte suas entregas avaliadas.</CardDescription>
        <div className="mt-3 flex flex-wrap gap-2">
          {([
            ["todos", "Todas"],
            ["modulo", "Módulo/Aula"],
            ["sprint", "Sprints"],
            ["laboratorio", "Laboratórios"],
            ["entrevista", "Entrevistas"],
          ] as const).map(([v, label]) => (
            <button key={v} type="button" onClick={() => setFilter(v)} className={`rounded-md border px-3 py-1.5 text-sm ${filter === v ? "border-accent-blue bg-accent-blue-soft text-text-primary" : "border-border-strong bg-surface text-text-secondary hover:bg-bg-secondary"}`}>{label}</button>
          ))}
        </div>
        {!ready ? (
          <p className="mt-3 text-sm text-text-muted">Carregando evidências salvas...</p>
        ) : items.length === 0 ? (
          <p className="mt-3 text-sm text-text-muted">Nenhuma evidência para este filtro. Entregas avaliadas em aulas (Aplicar/Demonstrar), laboratórios, simulações e entrevistas aparecem aqui.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {items.map((ev) => (
              <div key={ev.id} className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-text-primary">{formatDisplayTitle(ev.title)}</p>
                    <p className="mt-1 text-sm text-text-secondary">{ev.type} · {new Date(ev.createdAt).toLocaleString("pt-BR")}</p>
                    <p className="mt-1 text-xs text-text-muted">
                      {ev.moduleId != null ? `Módulo ${ev.moduleId}` : ""}{ev.lessonId ? ` · ${formatLessonReference(ev.moduleId ?? undefined, ev.lessonId)}` : ""}{ev.sprintId ? ` · ${formatSprintLabel(ev.sprintId)}` : ""}{ev.labId ? ` · ${formatLabLabel(ev.labId)}` : ""}
                      {ev.competencyIds?.length ? ` · Competências: ${ev.competencyIds.join(", ")}` : ""}
                    </p>
                  </div>
                  <button type="button" onClick={() => exportItem(ev.id)} className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-sm text-text-primary hover:bg-surface-elevated">Exportar (JSON)</button>
                </div>
                {ev.resultSummary && <p className="mt-2 text-sm text-text-secondary"><span className="font-medium text-text-primary">Resultado:</span> {ev.resultSummary}</p>}
                <p className="mt-1 text-xs text-text-muted">
                  <span className="font-medium text-text-primary">Status:</span> {statusLabel(ev.validationStatus)}
                </p>
                {(ev.artifact || ev.toolEnvironment || ev.commandExecuted || ev.executionResult || ev.evidenceReference || ev.validationMethod) && (
                  <div className="mt-2 space-y-1 text-xs text-text-secondary">
                    {ev.artifact && <p><span className="font-medium text-text-primary">Artefato:</span> {ev.artifact}</p>}
                    {ev.competencyDemonstrated && <p><span className="font-medium text-text-primary">Competência:</span> {ev.competencyDemonstrated}</p>}
                    {ev.problemContext && <p><span className="font-medium text-text-primary">Problema/cenário:</span> {ev.problemContext}</p>}
                    {ev.toolEnvironment && <p><span className="font-medium text-text-primary">Ferramenta/ambiente:</span> {ev.toolEnvironment}</p>}
                    {ev.commandExecuted && <p><span className="font-medium text-text-primary">Comando:</span> {ev.commandExecuted}</p>}
                    {ev.executionResult && <p><span className="font-medium text-text-primary">Resultado:</span> {ev.executionResult}</p>}
                    {ev.evidenceReference && <p><span className="font-medium text-text-primary">Evidência/referência:</span> {ev.evidenceReference}</p>}
                    {ev.validationMethod && <p><span className="font-medium text-text-primary">Validação:</span> {ev.validationMethod}</p>}
                  </div>
                )}
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-medium text-accent-blue">Ver conteúdo e critérios</summary>
                  <div className="mt-2 space-y-2 text-sm text-text-secondary">
                    <p className="font-medium text-text-primary">Critérios</p>
                    <ul className="list-disc pl-5">{ev.criteria.map((c) => <li key={c.id}>{c.title} ({c.dimension}): {c.description}</li>)}</ul>
                    <p className="font-medium text-text-primary">Conteúdo</p>
                    <pre className="whitespace-pre-wrap rounded-lg border border-border-subtle bg-surface p-3 text-xs text-text-secondary">{ev.content}</pre>
                  </div>
                </details>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
