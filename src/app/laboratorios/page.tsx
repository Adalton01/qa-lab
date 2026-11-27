"use client";

import { useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { useProgress } from "@/lib/persistence/client";
import { recordDeliverable } from "@/lib/progress/actions";

type Lab = {
  id: string; title: string; moduleId: number; context: string; objective: string;
  prerequisites: string[]; instructions: string[]; tools: string[]; inputs: string[];
  expectedArtifacts: string[]; criteria: string[]; evidenceGuide: string;
};

const LABS: Lab[] = [
  {
    id: "lab-req", title: "Análise de requisitos, critérios de aceite e riscos", moduleId: 2,
    context: "História: 'Como cliente, quero aplicar cupom no checkout para pagar menos'. Regras do produto: dinheiro dá 10% de desconto; VIP tem frete grátis; VIP após R$300 acumulados; não adicionar item sem estoque. Critérios de aceite não especificam acúmulo, validade, limite de uso, elegibilidade e mensagens.",
    objective: "Identificar ambiguidades, riscos e formular perguntas e critérios verificáveis.",
    prerequisites: ["Fundamentos de teste e análise de requisitos (Módulos 1-2)."],
    instructions: ["Leia a história e as regras do e-commerce.", "Liste ambiguidades, lacunas e inconsistências.", "Elabore perguntas objetivas para PO/dev.", "Identifique riscos (impacto/probabilidade) e proponha critérios de aceite testáveis."],
    tools: ["Editor de texto", "Template de análise/matriz de riscos (livre)"],
    inputs: ["História, regras de negócio e cenário do e-commerce fictício"],
    expectedArtifacts: ["Documento de análise com ambiguidades, perguntas, riscos e critérios propostos"],
    criteria: ["Clareza e objetividade", "Cobertura de regras e exceções", "Riscos relevantes e priorização", "Critérios verificáveis"],
    evidenceGuide: "Entregue o documento em texto/Markdown. Validação: revisão manual contra a demanda e conferência de que cada ambiguidade virou pergunta ou critério verificável.",
  },
  {
    id: "lab-tcases", title: "Planejamento e desenho de casos de teste", moduleId: 2,
    context: "Funcionalidade de carrinho: alterar quantidade, remover item, aplicar cupom e recalcular total com desconto à vista e frete VIP.",
    objective: "Criar cenários/casos de teste usando técnicas adequadas (partições, limites, combinações relevantes).",
    prerequisites: ["Técnicas de teste e critérios de aceitação (Módulo 2)."],
    instructions: ["Identifique condições, partições e valores limite.", "Defina cenários positivos, negativos e de limite.", "Escreva casos com pré-condições, passos, dados e resultado esperado.", "Indique rastreabilidade ao requisito/regra."],
    tools: ["Planilha ou documento de casos de teste"],
    inputs: ["Regras de desconto, cupom, estoque e frete VIP"],
    expectedArtifacts: ["Conjunto de casos de teste com cobertura justificada"],
    criteria: ["Aplicação de técnicas", "Cobertura e priorização", "Clareza e reprodutibilidade", "Resultados esperados verificáveis"],
    evidenceGuide: "Entregue uma planilha ou Markdown com ID, pré-condição, passos, dados e resultado esperado. Validação: execute cada caso em um ambiente controlado e registre pass/fail e evidência.",
  },
  {
    id: "lab-bug", title: "Reporte de defeito (Bug Report) com evidências", moduleId: 3,
    context: "Em execução simulada: cliente comum, produto R$ 200, cupom 'PROMO10' válido aplicado, pagamento em dinheiro selecionado. Total exibido sem aplicar 10% de desconto à vista; ao remover cupom, total recalcula corretamente.",
    objective: "Produzir um Bug Report completo, reproduzível e profissional.",
    prerequisites: ["Execução, evidências e comunicação de defeitos (Módulo 3)."],
    instructions: ["Defina título claro e objetivo.", "Descreva ambiente, pré-condições e dados.", "Liste passos para reprodução.", "Informe resultado esperado vs observado.", "Sugira severidade/prioridade com justificativa e evidências a anexar."],
    tools: ["Template de Bug Report (texto)"],
    inputs: ["Dados do cenário simulado e regras de negócio"],
    expectedArtifacts: ["Bug Report estruturado"],
    criteria: ["Reprodutibilidade", "Objetividade e completude", "Qualidade da análise de impacto", "Comunicação profissional"],
    evidenceGuide: "Entregue o relatório e uma evidência simulada ou real. Validação: outra pessoa deve reproduzir seguindo passos, ambiente e dados; registre o resultado esperado/observado.",
  },
  {
    id: "lab-exploratory", title: "Sessão de teste exploratório com Test Charter", moduleId: 10,
    context: "Checkout do e-commerce com combinações de cupom, forma de pagamento, perfil VIP e itens no limite de estoque.",
    objective: "Planejar e registrar uma sessão exploratória orientada a riscos.",
    prerequisites: ["Design de testes e técnicas baseadas em experiência (Módulos 2-3)."],
    instructions: ["Defina missão, áreas, riscos e tempo (charter).", "Liste heurísticas/ideias de exploração.", "Registre descobertas, dúvidas e evidências necessárias.", "Comunique achados e riscos residuais."],
    tools: ["Template de Test Charter e notas de sessão"],
    inputs: ["Regras do checkout e cenários de risco"],
    expectedArtifacts: ["Test Charter e notas/resultados da sessão"],
    criteria: ["Foco e cobertura por risco", "Registro útil de descobertas", "Qualidade das evidências/comunicação"],
    evidenceGuide: "Entregue charter com missão, tempo, área e riscos, além das notas da sessão. Validação: revise cobertura por risco e cada achado com evidência.",
  },
  {
    id: "lab-api", title: "Testes de API com Postman e análise de contrato", moduleId: 6,
    context: "Endpoint POST /orders recebe {customerId, items, couponCode?, paymentMethod} e retorna {orderId, total, discounts, status}. Regras: dinheiro=10%, VIP frete grátis, sem estoque rejeita item. Possíveis erros: 400 validação, 409 conflito de estoque, 422 regra de negócio.",
    objective: "Definir validações de contrato e cenários funcionais/negativos de API com abordagem Postman.",
    prerequisites: ["HTTP/REST e testes de API (Módulo 6)."],
    instructions: ["Mapeie campos, tipos, obrigatoriedade e status codes.", "Defina cenários positivos e negativos (validação, estoque, regras).", "Especifique asserções sobre payload e totais.", "Descreva como organizaria coleção, variáveis e evidências no Postman."],
    tools: ["Postman (ou documento estruturado simulando coleção)"],
    inputs: ["Contrato descrito e regras de negócio"],
    expectedArtifacts: ["Matriz/checklist de cenários de API com validações e organização Postman"],
    criteria: ["Cobertura de contrato e regras", "Cenários negativos relevantes", "Precisão das validações", "Análise de riscos"],
    evidenceGuide: "Entregue coleção exportada ou especificação equivalente. Validação externa no Postman: execute cada request, guarde status/body/headers e exporte o runner/relatório.",
  },
  {
    id: "lab-js-api-automation", title: "Automação de API com JavaScript, Mocha, Chai e Supertest", moduleId: 7,
    context: "API do e-commerce fictício: POST /login, POST /cart/items, POST /checkout. Regras: sem estoque rejeita item; dinheiro aplica 10%; VIP frete grátis; total deve ser consistente.",
    objective: "Escrever testes automatizados de API em JavaScript com estrutura AAA e asserções claras.",
    prerequisites: ["JavaScript para QA e fundamentos de API (Módulos 6-7)."],
    instructions: ["Escolha 3 cenários: 1 positivo, 1 negativo, 1 regra de negócio.", "Escreva testes em JavaScript usando describe/it e expect/assert (Mocha/Chai/Supertest conceitual).", "Inclua Arrange/Act/Assert, dados de entrada e validações de status/body.", "Explique como executaria no CI e quais evidências guardaria."],
    tools: ["JavaScript, Mocha, Chai, Supertest (conceito/código)", "Editor de texto"],
    inputs: ["Contrato de API e regras de negócio"],
    expectedArtifacts: ["Script de testes de API com comentários e justificativa de cobertura"],
    criteria: ["Uso correto de JS e estrutura de teste", "Asserções relevantes", "Cobertura positiva/negativa/regra", "Clareza e manutenibilidade"],
    evidenceGuide: "Execute em Node: `npm init -y && npm i -D mocha chai supertest`; `npx mocha tests/*.spec.js`. Validação: guarde terminal, arquivo de teste e relatório; não marque como executado sem saída real.",
  },
  {
    id: "lab-playwright", title: "Automação E2E com Playwright", moduleId: 7,
    context: "Fluxo crítico: login, adicionar produto ao carrinho, aplicar cupom, selecionar pagamento em dinheiro e finalizar compra. Produto sem estoque deve ser bloqueado.",
    objective: "Criar testes E2E confiáveis com locators acessíveis e asserções claras.",
    prerequisites: ["JavaScript para QA e fundamentos de Playwright (Módulo 7)."],
    instructions: ["Escreva 2 testes Playwright: um fluxo feliz e um negativo (produto sem estoque ou cupom inválido).", "Use async/await e locators getByRole/getByLabel/getByText quando possível.", "Inclua asserções visíveis e dados de teste.", "Descreva como evitar flakiness e quais evidências capturar em falha."],
    tools: ["Playwright, JavaScript, Node.js"],
    inputs: ["Cenários de checkout do e-commerce"],
    expectedArtifacts: ["Scripts Playwright e nota de estratégia/estabilidade"],
    criteria: ["Locators robustos", "Asserções claras", "Cobertura positiva/negativa", "Preocupação com estabilidade"],
    evidenceGuide: "Execute em Node: `npm init playwright@latest` e `npx playwright test`. Validação: guarde arquivo .spec, comando, saída, relatório/trace ou screenshot real.",
  },
  {
    id: "lab-k6", title: "Teste de performance com k6", moduleId: 8,
    context: "Endpoint GET /products e POST /checkout em campanha promocional. Critérios: p95 < 500ms para GET, p95 < 2000ms para POST checkout, erro < 1%.",
    objective: "Criar script k6 e interpretar resultados com base em critérios.",
    prerequisites: ["JavaScript para QA e fundamentos de performance/k6 (Módulos 7-8)."],
    instructions: ["Escreva um script k6 com options, VUs/stages, checks e thresholds.", "Inclua pelo menos um GET e um POST.", "Descreva dados/ambiente necessários para o teste ser válido.", "Interprete um resultado hipotético e dê recomendação de release."],
    tools: ["k6, JavaScript"],
    inputs: ["Endpoints, critérios de performance e cenário de campanha"],
    expectedArtifacts: ["Script k6 e relatório de interpretação/recomendação"],
    criteria: ["Script correto", "Thresholds adequados", "Leitura de métricas", "Recomendação baseada em evidência"],
    evidenceGuide: "Instale k6 no sistema externo e execute `k6 run script.js`. Validação: guarde script, comando, summary, thresholds e interpretação; não inferir métricas sem execução.",
  },
  {
    id: "lab-cicd", title: "CI/CD, Git e gates de qualidade", moduleId: 9,
    context: "Pull request altera regra de cupom no checkout. Pipeline executa lint, testes unitários, API e E2E. O teste E2E de checkout falhou no CI, mas passou localmente.",
    objective: "Analisar falha de pipeline e propor decisão de qualidade com evidências.",
    prerequisites: ["Git/GitHub, automação e CI/CD (Módulos 5, 7, 9)."],
    instructions: ["Descreva passos de investigação da falha (logs, ambiente, dados, flakiness, reprodução).", "Defina se a PR deve ser bloqueada.", "Escreva comentário de PR profissional com evidência e recomendação.", "Proponha gate de qualidade para evitar regressão semelhante."],
    tools: ["Git/GitHub, CI/CD (conceito), logs de teste"],
    inputs: ["Cenário de falha de pipeline e regras do checkout"],
    expectedArtifacts: ["Análise de falha, comentário de PR e proposta de gate"],
    criteria: ["Raciocínio de investigação", "Comunicação profissional", "Decisão baseada em risco", "Qualidade do gate proposto"],
    evidenceGuide: "Entregue análise, comentário de PR e YAML de gate. Validação externa no GitHub Actions: guarde run ID/log, falha reproduzida e decisão registrada.",
  },
  {
    id: "lab-integrado", title: "Projeto integrado de QA: do requisito à decisão de release", moduleId: 10,
    context: "Nova demanda: 'Cliente pode usar cupom de primeira compra. Pagamento em dinheiro mantém 10% de desconto. Cliente vira VIP após R$300 acumulados. Não permitir compra de item sem estoque.' Entrega prevista para fim da sprint.",
    objective: "Produzir um pacote integrado de QA com análise, testes, bug, automação e recomendação.",
    prerequisites: ["Módulos 1-9 (ou progresso equivalente)."],
    instructions: ["Faça análise de requisitos e riscos.", "Crie 5 casos de teste prioritários.", "Escreva 1 bug report hipotético de alta severidade.", "Defina 1 teste de API e 1 teste Playwright para automação.", "Conclua com recomendação go/no-go e riscos residuais."],
    tools: ["Templates QA, JavaScript/Playwright/Postman/k6 (conceitual conforme aplicável)"],
    inputs: ["Demanda e regras do e-commerce fictício"],
    expectedArtifacts: ["Pacote integrado de QA com evidências e recomendação"],
    criteria: ["Cobertura ponta a ponta", "Qualidade dos artefatos", "Rastreabilidade e risco", "Comunicação profissional de decisão"],
    evidenceGuide: "Entregue um pacote com análise, casos, bug, scripts/referências e decisão. Validação: revisão cruzada por rastreabilidade e evidências; execuções externas devem ser anexadas/referenciadas.",
  },
];

function LabWorkspace({ lab }: { lab: Lab }) {
  const { state, update } = useProgress();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const related = state.portfolio.filter((p) => p.labId === lab.id);

  return (
    <Card>
      <p className="text-xs font-semibold uppercase tracking-wide text-accent-blue">Laboratório · Módulo {lab.moduleId}</p>
      <CardTitle className="mt-1 text-lg">{lab.title}</CardTitle>
      <CardDescription>{lab.objective}</CardDescription>
      <dl className="mt-4 grid gap-3 text-sm">
        <div><dt className="font-medium text-text-primary">Contexto profissional</dt><dd className="mt-1 text-text-secondary">{lab.context}</dd></div>
        <div><dt className="font-medium text-text-primary">Pré-requisitos</dt><dd className="mt-1 text-text-secondary">{lab.prerequisites.join(" ")}</dd></div>
        <div><dt className="font-medium text-text-primary">Instruções</dt><dd className="mt-1 text-text-secondary"><ul className="list-disc pl-5">{lab.instructions.map((i) => <li key={i}>{i}</li>)}</ul></dd></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><dt className="font-medium text-text-primary">Ferramentas</dt><dd className="mt-1 text-text-secondary">{lab.tools.join(", ")}</dd></div>
          <div><dt className="font-medium text-text-primary">Insumos/dados</dt><dd className="mt-1 text-text-secondary">{lab.inputs.join("; ")}</dd></div>
        </div>
        <div><dt className="font-medium text-text-primary">Artefatos esperados</dt><dd className="mt-1 text-text-secondary"><ul className="list-disc pl-5">{lab.expectedArtifacts.map((i) => <li key={i}>{i}</li>)}</ul></dd></div>
        <div><dt className="font-medium text-text-primary">Critérios de avaliação</dt><dd className="mt-1 text-text-secondary"><ul className="list-disc pl-5">{lab.criteria.map((i) => <li key={i}>{i}</li>)}</ul></dd></div>
        <div><dt className="font-medium text-text-primary">Como produzir e validar a evidência</dt><dd className="mt-1 text-text-secondary">{lab.evidenceGuide}</dd></div>
      </dl>
      <label className="mt-4 block text-sm font-medium text-text-primary" htmlFor={`lab-${lab.id}`}>Seu entregável / artefato</label>
      <textarea id={`lab-${lab.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={9} className="mt-2 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-text-primary" placeholder="Produza o artefato solicitado com base no contexto, nas instruções e nos critérios." />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="rounded-lg bg-accent-blue-action px-4 py-2 text-sm font-medium text-white hover:opacity-90" onClick={() => {
          if (!text.trim()) { setMsg("Escreva seu entregável antes de enviar."); return; }
          let resultMsg = "";
          update((prev) => {
            const { next, feedback } = recordDeliverable(prev, {
              title: lab.title,
              type: "Laboratório",
              prompt: `${lab.objective}\n${lab.context}`,
              content: text,
              moduleId: lab.moduleId,
              labId: lab.id,
              route: "/laboratorios",
            });
            resultMsg = `Entrega registrada (${feedback.outcome}). ${feedback.summary}`;
            return next;
          });
          setMsg(resultMsg);
          setText("");
        }}>Enviar entrega</button>
        {related.length > 0 && <span className="text-xs text-text-muted">{related.length} entrega(s) registrada(s) para este laboratório.</span>}
      </div>
      {msg && <p className="mt-2 text-sm text-accent-blue">{msg}</p>}
    </Card>
  );
}

export default function LaboratoriosPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-accent-blue">Laboratórios</p>
        <h1 className="mt-2 text-2xl font-semibold text-text-primary">Prática guiada e aplicada</h1>
        <p className="mt-2 max-w-3xl text-sm text-text-secondary">
          Laboratórios com contexto profissional, pré-requisitos, objetivo, instruções, ferramentas, artefatos esperados e critérios de avaliação. Entregas avaliadas geram evidências no portfólio.
        </p>
      </header>
      <div className="grid gap-4">
        {LABS.map((lab) => <LabWorkspace key={lab.id} lab={lab} />)}
      </div>
    </div>
  );
}
