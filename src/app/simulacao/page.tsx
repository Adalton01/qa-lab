"use client";

import { useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { formatSprintLabel } from "@/lib/formatters/labels";
import { useProgress } from "@/lib/persistence/client";
import { recordDeliverable } from "@/lib/progress/actions";

type Sprint = {
  id: string;
  title: string;
  focus: string;
  context: string;
  demand: string;
  requirements: string[];
  decisions: string[];
  artifacts: string[];
  criteria: string[];
  deliverable: string;
};

const SPRINTS: Sprint[] = [
  { id: "S0", title: "Onboarding", focus: "Conhecer produto, backlog, ambiente e rotina do time.", context: "Você entrou no time do e-commerce fictício. Há backlog inicial, regras de negócio definidas e dúvidas sobre ambientes e critérios.", demand: "Preparar-se para atuar na sprint: entender produto, identificar riscos iniciais e alinhar comunicação.", requirements: ["Regras: dinheiro=10% desconto, sem estoque não adiciona, VIP frete grátis, VIP após R$300 acumulados.", "Fluxos: cadastro, login, catálogo, carrinho, cupons, pagamento, pedidos, histórico."], decisions: ["Quais perguntas fazer em refinamento/daily?", "Quais riscos iniciais priorizar?", "Como organizar evidências e comunicação?"], artifacts: ["Plano de onboarding", "Lista de perguntas e riscos", "Checklist de entendimento do produto"], criteria: ["Clareza das perguntas", "Identificação de riscos relevantes", "Organização e comunicação profissional"], deliverable: "Plano de onboarding, perguntas e riscos iniciais" },
  { id: "S1", title: "Acesso e identidade", focus: "Cadastro, login e critérios de aceite incompletos.", context: "História: 'Como cliente, quero me cadastrar e fazer login para comprar'. Critérios não detalham senha, bloqueio, recuperação e mensagens.", demand: "Analisar requisitos, levantar ambiguidades e propor cenários/casos iniciais.", requirements: ["Cadastro com dados básicos e validações.", "Login com credenciais válidas/inválidas.", "Recuperação de senha (escopo a esclarecer)."], decisions: ["Quais regras precisam de esclarecimento?", "Quais cenários são críticos (feliz, alternativo, negativo)?", "Que dados de teste são necessários?"], artifacts: ["Análise de requisitos", "Perguntas de refinamento", "Cenários/casos de teste iniciais"], criteria: ["Cobertura de cenários e ambiguidades", "Critérios verificáveis propostos", "Rastreabilidade e clareza"], deliverable: "Análise de requisitos e casos iniciais de acesso" },
  { id: "S2", title: "Descoberta e escolha", focus: "Catálogo, busca, filtros e planejamento por risco.", context: "Nova busca com filtros (preço, categoria, disponibilidade). Regras de ordenação e combinação de filtros estão vagas.", demand: "Planejar testes com foco em risco e definir cobertura.", requirements: ["Busca por termo e filtros combinados.", "Exibir apenas produtos disponíveis conforme regra de estoque.", "Ordenação consistente (a definir)."], decisions: ["Quais riscos têm maior impacto?", "Quais técnicas/casos priorizar?", "Como validar combinações relevantes?"], artifacts: ["Matriz de riscos", "Plano/casos de teste", "Dados de teste sugeridos"], criteria: ["Priorização por risco", "Cobertura adequada", "Justificativa das escolhas"], deliverable: "Matriz de riscos e plano de testes de catálogo" },
  { id: "S3", title: "Disponibilidade", focus: "Estoque, limites e reporte de defeitos.", context: "Relato: em algumas condições, item sem estoque pôde ser adicionado ao carrinho. Ambiente de teste com produtos de estoque 0 e 1.", demand: "Investigar, definir cenários e redigir Bug Report claro.", requirements: ["Não permitir adicionar produtos sem estoque.", "Atualizar disponibilidade ao mudar quantidade.", "Mensagens e comportamento consistentes."], decisions: ["Como reproduzir e isolar o problema?", "Qual severidade/prioridade sugerir?", "Quais evidências coletar?"], artifacts: ["Cenários de teste", "Bug Report", "Evidências esperadas (passos, esperado x observado)"], criteria: ["Reprodutibilidade e objetividade", "Análise de impacto", "Qualidade da comunicação"], deliverable: "Bug Report e cenários de estoque" },
  { id: "S4", title: "Conversão", focus: "Carrinho, cupons, descontos, reteste e regressão.", context: "Implementada correção no estoque e alteração em cupons. Regra: dinheiro dá 10%; cupom tem elegibilidade; interação precisa ser validada.", demand: "Validar correção, executar reteste e definir regressão mínima.", requirements: ["Cupom aplicado conforme elegibilidade.", "Desconto de 10% no pagamento em dinheiro.", "Total calculado corretamente sem inconsistências."], decisions: ["O que entra em reteste vs regressão?", "Quais combinações de desconto/cupom testar?", "Como evidenciar resultados?"], artifacts: ["Casos de reteste e regressão", "Evidências de execução", "Relato de status"], criteria: ["Seleção adequada de testes", "Cobertura de regras críticas", "Evidências e comunicação"], deliverable: "Plano/evidências de reteste e regressão do carrinho" },
  { id: "S5", title: "Transação", focus: "Pagamentos, APIs e contratos.", context: "Endpoint POST /orders calcula total e cria pedido. Respostas variam por meio de pagamento e erros de validação.", demand: "Analisar contrato de API e propor validações funcionais e negativas.", requirements: ["Request com itens, cupom, forma de pagamento e cliente.", "Response com status, id do pedido e total.", "Erros tratados com códigos/mensagens adequados."], decisions: ["Quais cenários positivos/negativos cobrir?", "Como validar contrato (campos, tipos, status)?", "Quais riscos de integração comunicar?"], artifacts: ["Análise de contrato", "Cenários de teste de API", "Checklist de validações"], criteria: ["Cobertura de contrato e regras", "Cenários negativos relevantes", "Clareza técnica"], deliverable: "Análise de contrato e cenários de API de pedidos" },
  { id: "S6", title: "Fechamento", focus: "Pedidos e estratégia de automação E2E.", context: "Fluxo crítico: login → catálogo → carrinho → checkout → pedido → histórico. Time quer automatizar pontos críticos.", demand: "Definir estratégia de automação e critérios de sucesso.", requirements: ["Fluxo de ponta a ponta funcional e rastreável.", "Dados e pré-condições controláveis.", "Feedback confiável de execução."], decisions: ["O que automatizar primeiro e por quê?", "Quais riscos de flakiness/ambiente existem?", "Quais verificações são essenciais?"], artifacts: ["Estratégia de automação", "Seleção de casos candidatos", "Critérios de aceite/qualidade"], criteria: ["Priorização e viabilidade", "Critérios objetivos", "Consciência de riscos"], deliverable: "Estratégia de automação e casos candidatos" },
  { id: "S7", title: "Confiabilidade", focus: "Performance com k6 e interpretação de métricas.", context: "Campanha deve aumentar acessos ao checkout e consulta de pedidos. Há preocupação com latência e erros.", demand: "Planejar teste de performance e definir como interpretar resultados.", requirements: ["Cenários de carga para checkout e consulta.", "Métricas: latência, throughput, taxa de erro.", "Critérios de aceitação de performance (a propor)."], decisions: ["Qual tipo de teste (smoke/load/stress)?", "Quais ramp-ups e limites?", "Como comunicar riscos e recomendações?"], artifacts: ["Plano de performance", "Cenário de execução (conceitual/script)", "Relatório de interpretação"], criteria: ["Adequação do plano", "Leitura de métricas", "Recomendação fundamentada"], deliverable: "Plano e análise de performance" },
  { id: "S8", title: "Entrega contínua", focus: "Pipeline, gates e regressão pós-deploy.", context: "Pipeline com etapas de build e testes apresenta falhas intermitentes; há pressão para liberar.", demand: "Analisar sinais do pipeline e recomendar decisão de qualidade.", requirements: ["Execução de testes automatizados no pipeline.", "Critérios de entrada/saída de release.", "Rastreabilidade de falhas."], decisions: ["Bloquear ou liberar com mitigação?", "Quais evidências suportam a decisão?", "Como tratar falhas intermitentes?"], artifacts: ["Análise de pipeline", "Checklist de release", "Comunicação de risco/recomendação"], criteria: ["Qualidade da análise", "Decisão baseada em evidência", "Comunicação clara"], deliverable: "Análise de pipeline e recomendação de release" },
  { id: "S9", title: "Capstone", focus: "Demanda integrada ponta a ponta.", context: "Nova regra: cupom não cumulativo com desconto à vista, exceto campanha específica. Impacta carrinho, checkout, pedido e relatórios.", demand: "Conduzir ciclo completo de QA e entregar relatório integrado.", requirements: ["Análise de requisitos e riscos.", "Planejamento e execução (funcional, API/regressão conforme aplicável).", "Defeitos, retestes e evidências.", "Comunicação e recomendação final."], decisions: ["Escopo e priorização sob restrição de tempo", "Cobertura mínima aceitável", "Recomendação de liberação e riscos residuais"], artifacts: ["Relatório integrado (análise, riscos, testes, defeitos, evidências, recomendação)", "Rastreabilidade das decisões"], criteria: ["Integração das competências", "Qualidade dos artefatos", "Fundamentação e comunicação"], deliverable: "Relatório integrado de QA (capstone)" },
];

function SprintWorkspace({ sprint }: { sprint: Sprint }) {
  const { state, update } = useProgress();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const count = state.portfolio.filter((p) => p.sprintId === sprint.id).length;

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-blue">{formatSprintLabel(sprint.id)}</p>
          <p className="mt-1 font-medium text-text-primary">{sprint.title}</p>
          <p className="mt-1 text-sm text-text-secondary">{sprint.focus}</p>
        </div>
        <span className="rounded-full border border-border-subtle bg-bg-secondary px-3 py-1 text-xs text-text-secondary">{count > 0 ? `${count} entrega(s)` : "não iniciado"}</span>
      </div>
      <div className="mt-3 grid gap-3 text-sm">
        <p className="text-text-secondary"><span className="font-medium text-text-primary">Contexto:</span> {sprint.context}</p>
        <p className="text-text-secondary"><span className="font-medium text-text-primary">Demanda:</span> {sprint.demand}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><p className="font-medium text-text-primary">Requisitos/insumos</p><ul className="mt-1 list-disc pl-5 text-text-secondary">{sprint.requirements.map((i) => <li key={i}>{i}</li>)}</ul></div>
          <div><p className="font-medium text-text-primary">Decisões esperadas</p><ul className="mt-1 list-disc pl-5 text-text-secondary">{sprint.decisions.map((i) => <li key={i}>{i}</li>)}</ul></div>
          <div><p className="font-medium text-text-primary">Artefatos a produzir</p><ul className="mt-1 list-disc pl-5 text-text-secondary">{sprint.artifacts.map((i) => <li key={i}>{i}</li>)}</ul></div>
          <div><p className="font-medium text-text-primary">Critérios de avaliação</p><ul className="mt-1 list-disc pl-5 text-text-secondary">{sprint.criteria.map((i) => <li key={i}>{i}</li>)}</ul></div>
        </div>
      </div>
      <p className="mt-3 text-sm text-text-muted">Entregável principal: {sprint.deliverable}.</p>
      <label className="mt-3 block text-sm font-medium text-text-primary" htmlFor={`sp-${sprint.id}`}>Seu registro de trabalho (análise, decisões, artefatos, evidências e comunicação)</label>
      <textarea id={`sp-${sprint.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={7} className="mt-2 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-text-primary" placeholder={`Documente sua atuação na ${formatSprintLabel(sprint.id)}: contexto considerado, decisões, testes/análises, resultados, defeitos/riscos e recomendação.`} />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" className="rounded-lg bg-accent-blue-action px-4 py-2 text-sm font-medium text-white hover:opacity-90" onClick={() => {
          if (!text.trim()) { setMsg("Registre sua entrega antes de enviar."); return; }
          let resultMsg = "";
          update((prev) => {
            const { next, feedback } = recordDeliverable(prev, { title: `${formatSprintLabel(sprint.id)} — ${sprint.deliverable}`, type: "Simulação profissional", prompt: `${sprint.context}\nDemanda: ${sprint.demand}`, content: text, sprintId: sprint.id, route: "/simulacao" });
            resultMsg = `Entrega registrada (${feedback.outcome}). ${feedback.summary}`;
            return next;
          });
          setMsg(resultMsg);
          setText("");
        }}>Registrar entrega</button>
        {count > 0 && <span className="text-xs text-text-muted">{count} evidência(s) no portfólio para {formatSprintLabel(sprint.id)}.</span>}
      </div>
      {msg && <p className="mt-2 text-sm text-accent-blue">{msg}</p>}
    </Card>
  );
}

export default function SimulacaoPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Simulação profissional</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Rotina de um QA em um e-commerce fictício</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          Atue como QA em demandas realistas (S0–S9): analise requisitos, identifique riscos, planeje e execute testes, registre defeitos, realize retestes/regressões e comunique resultados com base em evidências.
        </p>
      </header>

      <Card>
        <CardTitle>Produto simulado e regras de negócio</CardTitle>
        <CardDescription>Base consistente para exercícios, laboratórios e simulações.</CardDescription>
        <ul className="mt-4 grid gap-2 text-sm text-text-secondary sm:grid-cols-2">
          <li>Cadastro, login, catálogo, produtos, estoque, carrinho, cupons, pagamentos, pedidos e histórico de compras.</li>
          <li>Pagamento em dinheiro concede 10% de desconto.</li>
          <li>Não permitir adicionar ao carrinho produtos sem estoque.</li>
          <li>Clientes VIP recebem frete grátis.</li>
          <li>Cliente torna-se VIP após acumular R$ 300 em compras.</li>
        </ul>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Evolução da simulação (S0–S9)</h2>
        <div className="grid gap-4">
          {SPRINTS.map((s) => <SprintWorkspace key={s.id} sprint={s} />)}
        </div>
      </section>
    </div>
  );
}
