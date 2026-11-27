"use client";

import { useMemo, useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { glossaryTerms } from "@/content/glossary";

export default function GlossarioPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return glossaryTerms;
    return glossaryTerms.filter((t) =>
      [t.term, t.translation, t.definition, t.technicalExplanation, t.qaRoutineExample, t.ecommerceExample, t.relatedModuleIds.join(" ")]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Glossário</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Termos técnicos de QA em contexto</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          Terminologias técnicas podem permanecer em inglês. Cada termo inclui tradução, definição, explicação técnica, exemplos e aplicação na rotina de QA.
        </p>
      </header>

      <Card>
        <label htmlFor="glossario-busca" className="block text-sm font-medium text-text-primary">
          Pesquisar termo
        </label>
        <p className="mt-1 text-sm text-text-secondary">Busque por nome, tradução, definição, contexto ou módulo.</p>
        <input
          id="glossario-busca"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex.: regression, defeito, API..."
          className="mt-3 w-full rounded-lg border border-border-strong bg-bg-secondary px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted"
        />
      </Card>

      <div className="grid gap-4">
        {filtered.map((t) => (
          <Card key={t.id}>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <CardTitle className="text-lg">{t.term}</CardTitle>
              <p className="text-sm font-medium text-accent-blue">{t.translation}</p>
            </div>
            <dl className="mt-4 grid gap-3 text-sm">
              <div><dt className="font-medium text-text-primary">Definição simples</dt><dd className="mt-1 text-text-secondary">{t.definition}</dd></div>
              <div><dt className="font-medium text-text-primary">Explicação técnica</dt><dd className="mt-1 text-text-secondary">{t.technicalExplanation}</dd></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><dt className="font-medium text-text-primary">Exemplo cotidiano</dt><dd className="mt-1 text-text-secondary">{t.everydayExample}</dd></div>
                <div><dt className="font-medium text-text-primary">Aplicação na rotina de QA</dt><dd className="mt-1 text-text-secondary">{t.qaRoutineExample}</dd></div>
              </div>
              <div><dt className="font-medium text-text-primary">Exemplo no e-commerce fictício</dt><dd className="mt-1 text-text-secondary">{t.ecommerceExample}</dd></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><dt className="font-medium text-text-primary">Módulos relacionados</dt><dd className="mt-1 text-text-secondary">{t.relatedModuleIds.map((m) => `Módulo ${m}`).join(", ")}</dd></div>
                <div><dt className="font-medium text-text-primary">Referências</dt><dd className="mt-1 text-text-secondary">{t.references.map((r) => r.label).join("; ") || "—"}</dd></div>
              </div>
            </dl>
          </Card>
        ))}
        {filtered.length === 0 && (
          <Card>
            <CardTitle>Nenhum termo encontrado</CardTitle>
            <CardDescription>Tente outro termo em inglês, português ou contexto de uso.</CardDescription>
          </Card>
        )}
      </div>
    </div>
  );
}
