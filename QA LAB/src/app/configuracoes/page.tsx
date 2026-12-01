"use client";

import { useRef, useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { useProgress } from "@/lib/persistence/client";
import { clearState, exportState, importState } from "@/lib/persistence/storage";

export default function ConfiguracoesPage() {
  const { state, replace, error } = useProgress();
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const doExport = () => {
    const json = exportState(state);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qa-lab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Backup exportado com sucesso.");
  };

  const doImport = async (file: File) => {
    const text = await file.text();
    const res = importState(text);
    if (!res.ok || !res.state) {
      setMessage("Não foi possível importar o arquivo. Verifique se é um backup válido do QA LAB.");
      return;
    }
    replace(res.state);
    setMessage(
      res.warnings?.length
        ? `Importação concluída com avisos: ${res.warnings.join(" ")}`
        : "Dados importados com sucesso. Seu progresso foi restaurado.",
    );
  };

  const doClear = () => {
    if (!confirm("Tem certeza que deseja apagar os dados locais de progresso e preferências desta sessão? Esta ação não pode ser desfeita.")) return;
    clearState();
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Configurações</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Preferências e dados da plataforma</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          Ajuste acessibilidade e gerencie informações da sua formação. As preferências de acessibilidade são salvas entre sessões.
        </p>
      </header>

      {error && <Card className="border-accent-red/40"><p className="text-sm text-accent-red">{error}</p></Card>}
      {message && <Card className="border-accent-blue/40"><p className="text-sm text-accent-blue">{message}</p></Card>}

      <Card>
        <CardTitle>Acessibilidade e tema</CardTitle>
        <CardDescription>Controles permanentes disponíveis no topo da aplicação.</CardDescription>
        <ul className="mt-4 space-y-2 text-sm text-text-secondary">
          <li><span className="font-medium text-text-primary">A− / A / A+:</span> diminuir, restaurar e aumentar o tamanho da fonte.</li>
          <li><span className="font-medium text-text-primary">Alto contraste:</span> melhora legibilidade e distinção visual.</li>
          <li><span className="font-medium text-text-primary">Tema:</span> alternância entre tema escuro e tema claro.</li>
          <li><span className="font-medium text-text-primary">Navegação por teclado e foco visível:</span> suporte para interação sem mouse.</li>
          <li><span className="font-medium text-text-primary">Layout responsivo:</span> adaptação a diferentes tamanhos de tela e níveis de ampliação.</li>
        </ul>
      </Card>

      <Card>
        <CardTitle>Idioma e terminologia</CardTitle>
        <CardDescription>Toda a interface e conteúdo em português brasileiro.</CardDescription>
        <p className="mt-3 text-sm text-text-secondary">
          Termos técnicos podem permanecer em inglês e possuem explicação contextual em português (tooltip quando aplicável e consulta no glossário).
        </p>
      </Card>

      <Card>
        <CardTitle>Dados, persistência e backup</CardTitle>
        <CardDescription>Persistência local estruturada com validação e versionamento do modelo de dados.</CardDescription>
        <ul className="mt-4 space-y-2 text-sm text-text-secondary">
          <li>Progresso, tentativas, feedbacks, revisões, portfólio e preferências são salvos automaticamente no navegador.</li>
          <li>Exportação gera um backup em JSON; importação restaura dados válidos.</li>
          <li>Se não houver registros recuperáveis, a plataforma exibe estados iniciais sem inventar progresso.</li>
        </ul>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div><dt className="text-text-muted">Tentativas registradas</dt><dd className="font-medium text-text-primary">{state.attempts.length}</dd></div>
          <div><dt className="text-text-muted">Revisões</dt><dd className="font-medium text-text-primary">{state.reviews.length}</dd></div>
          <div><dt className="text-text-muted">Evidências no portfólio</dt><dd className="font-medium text-text-primary">{state.portfolio.length}</dd></div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={doExport} className="rounded-lg bg-accent-blue-action px-4 py-2 text-sm font-medium text-white hover:opacity-90">Exportar backup (JSON)</button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-elevated">Importar backup</button>
          <button type="button" onClick={doClear} className="rounded-lg border border-accent-red/40 bg-accent-red-soft px-4 py-2 text-sm font-medium text-text-primary hover:opacity-90">Apagar dados locais</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void doImport(f); e.currentTarget.value = ""; }} />
        </div>
      </Card>
    </div>
  );
}
