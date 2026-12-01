import type { GlossaryTerm } from "@/types";

export const glossaryTerms: GlossaryTerm[] = [
  {
    id: "regression-testing",
    term: "Regression Testing",
    translation: "Teste de regressão",
    definition: "Verificação para confirmar que mudanças não introduziram defeitos em funcionalidades que já funcionavam.",
    technicalExplanation:
      "Execução de testes relacionados a funcionalidades previamente validadas após alterações no software, para detectar efeitos colaterais indesejados.",
    everydayExample:
      "Depois de trocar a fechadura da porta, você confere se a maçaneta, a chave e o trinco continuam funcionando normalmente.",
    qaRoutineExample:
      "Após uma correção, o QA executa testes de áreas impactadas e áreas relacionadas para reduzir o risco de quebra de comportamento existente.",
    ecommerceExample:
      "Depois de alterar a regra de cupons, o QA testa novamente login, carrinho, cálculo de frete e finalização de compra.",
    relatedModuleIds: [1, 3, 7, 10],
    references: [{ label: "ISTQB CTFL v4.0 - conceitos de teste e tipos de teste (consulta recomendada à versão vigente)", source: "ISTQB_CTFL" }],
  },
  {
    id: "bug-report",
    term: "Bug Report",
    translation: "Relatório de defeito",
    definition: "Registro estruturado de um problema observado para apoiar análise, correção e acompanhamento.",
    technicalExplanation:
      "Artefato que descreve resultado esperado e observado, passos para reprodução, evidências, ambiente, impacto e informações de rastreabilidade.",
    everydayExample:
      "Ao reportar um problema no elevador, você informa onde, quando, o que aconteceu e como outra pessoa pode perceber o problema.",
    qaRoutineExample:
      "O QA registra defeitos com evidências objetivas para facilitar triagem, correção, reteste e comunicação com o time.",
    ecommerceExample:
      "Relatar que o desconto de pagamento em dinheiro não foi aplicado no checkout, incluindo passos, pedido de teste, prints/logs e ambiente.",
    relatedModuleIds: [3, 4, 10],
    references: [{ label: "Boas práticas de gestão de defeitos em QA", source: "CONHECIMENTO_GERAL_QA" }],
  },
  {
    id: "test-case",
    term: "Test Case",
    translation: "Caso de teste",
    definition: "Conjunto de condições, passos e resultados esperados para verificar um comportamento específico.",
    technicalExplanation:
      "Especificação que pode incluir pré-condições, dados, ações e resultados esperados, apoiando execução repetível e rastreável.",
    everydayExample:
      "Uma receita com ingredientes, modo de preparo e resultado esperado do prato.",
    qaRoutineExample:
      "Usado para validar requisitos, critérios de aceitação e cenários de risco com clareza sobre o que deve acontecer.",
    ecommerceExample:
      "Validar que cliente VIP recebe frete grátis quando o pedido atende às regras configuradas.",
    relatedModuleIds: [2, 3, 4],
    references: [{ label: "ISTQB CTFL v4.0 - artefatos e atividades de teste", source: "ISTQB_CTFL" }],
  },
  {
    id: "test-suite",
    term: "Test Suite",
    translation: "Conjunto de testes",
    definition: "Agrupamento de testes relacionados com um objetivo comum.",
    technicalExplanation:
      "Coleção organizada de casos, scripts ou cenários agrupados por funcionalidade, risco, tipo de teste ou objetivo de execução.",
    everydayExample: "Uma pasta com várias receitas para o mesmo tipo de refeição.",
    qaRoutineExample:
      "Permite organizar execuções de smoke, regressão ou validações específicas e acompanhar cobertura.",
    ecommerceExample:
      "Conjunto de testes cobrindo autenticação, carrinho, cupons e checkout do e-commerce.",
    relatedModuleIds: [3, 7, 9],
    references: [{ label: "Documentação oficial das ferramentas de teste utilizadas no módulo correspondente", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "assertion",
    term: "Assertion",
    translation: "Verificação de uma condição esperada",
    definition: "Afirmação que compara o resultado obtido com o esperado em um teste.",
    technicalExplanation:
      "Mecanismo usado em testes automatizados para determinar sucesso ou falha com base em condições verificáveis.",
    everydayExample: "Conferir se o troco recebido é exatamente o valor correto.",
    qaRoutineExample:
      "Torna explícito o critério de sucesso do teste e facilita identificar o ponto de divergência.",
    ecommerceExample:
      "Verificar que a API de pedido retorna status esperado e que o valor total calculado está correto.",
    relatedModuleIds: [6, 7],
    references: [{ label: "Documentação oficial (ex.: Chai, Playwright) conforme contexto", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "test-charter",
    term: "Test Charter",
    translation: "Roteiro de missão para teste exploratório",
    definition: "Guia curto que define objetivo, foco e limites de uma sessão de teste exploratório.",
    technicalExplanation:
      "Artefato que orienta exploração com missão, áreas, riscos, tempo e perguntas relevantes, sem prescrever todos os passos.",
    everydayExample:
      "Um roteiro para avaliar a iluminação de um bairro em 30 minutos, sem definir cada rua com antecedência.",
    qaRoutineExample:
      "Ajuda a conduzir exploração com propósito, registrar descobertas e manter rastreabilidade do aprendizado.",
    ecommerceExample:
      "Explorar combinações de cupom, estoque e frete no checkout por 45 minutos focando riscos de cálculo.",
    relatedModuleIds: [2, 10],
    references: [{ label: "Práticas de teste exploratório baseadas em sessão", source: "CONHECIMENTO_GERAL_QA" }],
  },
  {
    id: "shift-left-testing",
    term: "Shift Left Testing",
    translation: "Antecipação das atividades de teste no ciclo de desenvolvimento",
    definition: "Abordagem que antecipa atividades de qualidade para fases iniciais do desenvolvimento.",
    technicalExplanation:
      "Prática de colaborar cedo em requisitos, refinamento e design para prevenir defeitos, esclarecer critérios e reduzir custo de correção.",
    everydayExample:
      "Revisar planta e materiais antes da obra, em vez de descobrir problemas apenas na entrega.",
    qaRoutineExample:
      "O QA participa de refinamentos para identificar ambiguidades, riscos e necessidades de teste antes da implementação.",
    ecommerceExample:
      "Questionar regras de desconto acumulado e validação de CEP durante a análise da história, antes do desenvolvimento.",
    relatedModuleIds: [0, 1, 4],
    references: [{ label: "ISTQB CTFL v4.0 e boas práticas de qualidade", source: "ISTQB_CTFL" }],
  },
  {
    id: "acceptance-criteria",
    term: "Acceptance Criteria",
    translation: "Critérios de aceitação",
    definition: "Condições que precisam ser atendidas para que uma demanda seja considerada aceita.",
    technicalExplanation:
      "Conjunto de regras verificáveis que descrevem comportamentos esperados, limites e condições de conclusão de uma história ou requisito.",
    everydayExample:
      "Ao encomendar um bolo, você define sabor, tamanho, horário de entrega e forma de pagamento como condições de aceite.",
    qaRoutineExample:
      "Orientam análise, derivação de testes e validação objetiva do que foi solicitado.",
    ecommerceExample:
      "Cupom de 10% válido apenas para clientes comuns, acima de R$ 100, sem acumular com frete grátis.",
    relatedModuleIds: [2, 4, 10],
    references: [{ label: "Práticas ágeis e análise de requisitos", source: "CONHECIMENTO_GERAL_QA" }],
  },
  {
    id: "severity-priority",
    term: "Severity / Priority",
    translation: "Severidade / Prioridade",
    definition: "Severidade indica impacto técnico/funcional do defeito; prioridade indica urgência de correção.",
    technicalExplanation:
      "Severidade avalia o quanto o defeito afeta o sistema ou usuário (ex.: bloqueio, perda de dados). Prioridade define a ordem de correção conforme negócio, risco e contexto de entrega.",
    everydayExample:
      "Um vazamento grande tem alta severidade; consertar antes de uma visita pode ter alta prioridade.",
    qaRoutineExample:
      "Um defeito cosmético pode ter baixa severidade, mas alta prioridade se afeta uma campanha importante.",
    ecommerceExample:
      "Falha que impede finalizar pagamento: alta severidade e alta prioridade. Texto desalinhado no rodapé: baixa severidade, prioridade variável.",
    relatedModuleIds: [3, 4, 10],
    references: [{ label: "Boas práticas de gestão de defeitos", source: "CONHECIMENTO_GERAL_QA" }],
  },
  {
    id: "smoke-test",
    term: "Smoke Test",
    translation: "Teste de fumaça",
    definition: "Verificação rápida para confirmar que as funções críticas básicas estão operando antes de testes mais profundos.",
    technicalExplanation:
      "Conjunto enxuto de verificações focado em fluxos essenciais (build/deploy utilizável, login, navegação principal) para decidir se vale prosseguir com a execução.",
    everydayExample:
      "Ao ligar um carro, verificar se dá partida, freia e acendem luzes básicas antes de uma viagem.",
    qaRoutineExample:
      "Executado após novo build para validar estabilidade mínima do ambiente e das funcionalidades principais.",
    ecommerceExample:
      "Confirmar que home, busca, carrinho e checkout abrem e respondem após um deploy.",
    relatedModuleIds: [1, 3, 9],
    references: [{ label: "ISTQB CTFL - conceitos de tipos de teste", source: "ISTQB_CTFL" }],
  },
  {
    id: "exploratory-testing",
    term: "Exploratory Testing",
    translation: "Teste exploratório",
    definition: "Abordagem em que aprendizado, design e execução de testes ocorrem de forma simultânea e guiada por objetivos.",
    technicalExplanation:
      "Teste baseado em experiência e investigação, frequentemente orientado por Test Charter, útil para descobrir riscos e comportamentos não previstos em scripts.",
    everydayExample:
      "Explorar um bairro novo com um objetivo (achar farmácias), aprendendo caminhos conforme anda.",
    qaRoutineExample:
      "Sessão focada em riscos do checkout para investigar combinações de cupom, estoque e pagamento.",
    ecommerceExample:
      "Explorar variações de frete, CEP e perfil VIP para identificar inconsistências de regra.",
    relatedModuleIds: [2, 10],
    references: [{ label: "Práticas de teste exploratório baseado em sessão", source: "CONHECIMENTO_GERAL_QA" }],
  },
  {
    id: "api",
    term: "API (Application Programming Interface)",
    translation: "Interface de Programação de Aplicações",
    definition: "Conjunto de regras e contratos que permite comunicação entre sistemas ou componentes.",
    technicalExplanation:
      "Em APIs web, clientes enviam requisições (método, endpoint, headers, payload) e recebem respostas (status, dados), seguindo contratos como REST/OpenAPI.",
    everydayExample:
      "O cardápio e o garçom funcionam como interface entre você e a cozinha.",
    qaRoutineExample:
      "Validar status codes, estrutura de resposta, regras de negócio e tratamento de erros de endpoints.",
    ecommerceExample:
      "Testar API de cálculo de desconto para garantir total correto com cupom e pagamento em dinheiro.",
    relatedModuleIds: [6, 7, 10],
    references: [{ label: "Documentação HTTP/REST e OpenAPI", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "cicd",
    term: "CI/CD (Continuous Integration / Continuous Delivery)",
    translation: "Integração Contínua / Entrega Contínua",
    definition: "Práticas e pipelines para integrar, validar e entregar mudanças de software com frequência e feedback rápido.",
    technicalExplanation:
      "Pipelines automatizam etapas como build, testes e deploy. O QA usa sinais do pipeline para avaliar qualidade, regressões e riscos de liberação.",
    everydayExample:
      "Uma linha de montagem com inspeções automáticas a cada etapa antes do produto seguir.",
    qaRoutineExample:
      "Acompanhar execução de testes no pipeline, analisar falhas e comunicar impacto na liberação.",
    ecommerceExample:
      "Pipeline executa testes de API e UI do checkout a cada mudança antes de publicar em staging.",
    relatedModuleIds: [5, 7, 9],
    references: [{ label: "Práticas e documentação de CI/CD", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "javascript",
    term: "JavaScript",
    translation: "JavaScript (linguagem de programação)",
    definition: "Linguagem de programação usada em navegadores, servidores (Node.js) e ferramentas de teste para criar comportamento e automações.",
    technicalExplanation:
      "Em QA, JavaScript é base para scripts de automação, manipulação de dados, validação de respostas e uso de ferramentas como Mocha/Chai, Supertest, Playwright e k6.",
    everydayExample: "Como aprender o idioma de uma cidade para conseguir resolver tarefas sozinho.",
    qaRoutineExample: "Criar função que calcula total esperado do carrinho e compara com resultado da aplicação.",
    ecommerceExample: "Validar regra de 10% no pagamento em dinheiro com um script JS antes de automatizar o E2E.",
    relatedModuleIds: [7, 8],
    references: [{ label: "MDN JavaScript", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "async-await",
    term: "async/await",
    translation: "assincronismo com async/await",
    definition: "Sintaxe do JavaScript para lidar com operações assíncronas de forma legível.",
    technicalExplanation:
      "`async` define função que retorna Promise; `await` aguarda a resolução antes de seguir. Essencial para testes de API e E2E.",
    everydayExample: "Pedir comida por app e aguardar a confirmação antes de sair.",
    qaRoutineExample: "Aguardar resposta da API antes de validar status e body.",
    ecommerceExample: "await request(app).post('/checkout').send(payload); depois validar total final.",
    relatedModuleIds: [7],
    references: [{ label: "MDN async/await", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "json",
    term: "JSON (JavaScript Object Notation)",
    translation: "Notação de Objetos JavaScript",
    definition: "Formato leve de texto para troca de dados entre sistemas, muito usado em APIs.",
    technicalExplanation:
      "`JSON.stringify` converte objeto em texto; `JSON.parse` converte texto em objeto. QA valida estrutura, campos e valores em respostas JSON.",
    everydayExample: "Formulário padronizado que qualquer setor consegue ler.",
    qaRoutineExample: "Validar que a resposta do checkout contém total, desconto e itens.",
    ecommerceExample: "{\"payment\":\"cash\",\"total\":90} — confirmar desconto de 10%.",
    relatedModuleIds: [6, 7],
    references: [{ label: "MDN JSON", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "try-catch",
    term: "try/catch",
    translation: "tratamento de erro (tentar/capturar)",
    definition: "Estrutura do JavaScript para capturar e tratar erros em tempo de execução.",
    technicalExplanation:
      "Permite registrar contexto do erro e evitar falhas silenciosas. Em testes, ajuda a diagnosticar falhas de rede, parsing ou dados.",
    everydayExample: "Tentar abrir uma porta; se a chave falhar, registrar o problema e buscar alternativa.",
    qaRoutineExample: "Capturar erro de parse JSON e incluir body bruto na evidência.",
    ecommerceExample: "Tratar timeout na API de checkout e reportar evidência com horário e payload.",
    relatedModuleIds: [7],
    references: [{ label: "MDN try...catch", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "locator",
    term: "Locator",
    translation: "localizador de elemento",
    definition: "Estratégia usada por ferramentas de automação para encontrar elementos na interface.",
    technicalExplanation:
      "No Playwright, prefira locators acessíveis como getByRole, getByLabel e getByText. Seletores frágeis aumentam flakiness.",
    everydayExample: "Procurar alguém pelo nome e função, não pela posição na fila.",
    qaRoutineExample: "Usar getByRole('button', { name: 'Entrar' }) em vez de seletor CSS frágil.",
    ecommerceExample: "Localizar campo Cupom por label e validar mensagem por texto visível.",
    relatedModuleIds: [7],
    references: [{ label: "Playwright Locators", source: "DOCUMENTACAO_OFICIAL" }],
  },
  {
    id: "flaky-test",
    term: "Flaky Test",
    translation: "teste instável/intermitente",
    definition: "Teste automatizado que passa e falha sem mudança relevante, reduzindo confiança.",
    technicalExplanation:
      "Causas comuns: timing, dados compartilhados, ambiente, dependências externas e seletores frágeis. Deve-se corrigir a causa raiz.",
    everydayExample: "Lâmpada que acende às vezes: o problema é a instalação, não o ato de ligar.",
    qaRoutineExample: "Teste E2E falha só no CI; investigar dados, espera, rede e isolamento.",
    ecommerceExample: "Teste de checkout falha intermitentemente por usar produto com estoque compartilhado.",
    relatedModuleIds: [7, 9],
    references: [{ label: "Práticas de automação confiável", source: "CONHECIMENTO_GERAL_QA" }],
  },
  {
    id: "p95-p99",
    term: "p95 / p99 (Percentis)",
    translation: "percentil 95 / percentil 99",
    definition: "Métricas que indicam o tempo de resposta abaixo do qual 95% ou 99% das requisições foram atendidas.",
    technicalExplanation:
      "A média esconde caudas lentas. p95/p99 mostram experiência real sob carga e são usados em thresholds de performance.",
    everydayExample: "95 entregas em 30 min, mas 1 em 2h: a média parece ok, a cauda não.",
    qaRoutineExample: "Definir threshold p95 < 500ms e observar p99 para detectar degradação.",
    ecommerceExample: "Checkout com p99 alto causa abandono em pico de campanha mesmo com média aceitável.",
    relatedModuleIds: [8],
    references: [{ label: "k6 Metrics", source: "DOCUMENTACAO_OFICIAL" }],
  },
];

export function getGlossaryTerm(id: string) {
  return glossaryTerms.find((t) => t.id === id);
}
