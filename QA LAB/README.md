# QA LAB

QA LAB é um projeto pessoal de estudo e desenvolvimento profissional em Quality Assurance (QA). Não é produto comercial, SaaS, plataforma paga nem serviço para clientes. O objetivo é servir como ambiente de aprendizagem, prática, simulação profissional e produção de evidências de estudo em QA.

## Objetivo educacional

A plataforma conecta três pilares:

- **Preparação profissional**: comunicação, entrevistas, portfólio, raciocínio e tomada de decisão.
- **Simulação da rotina de QA**: análise de requisitos, planejamento, execução, defeitos, regressão, reporte e colaboração.
- **Formação técnica**: fundamentos de testes, Scrum/Jira/Zephyr (conceitos), Git/GitHub, APIs/Postman/Swagger, JavaScript, Mocha/Chai/Supertest, Playwright, k6 e CI/CD.

## Tecnologias

- Next.js 16 (App Router)
- React 19
- TypeScript (strict)
- Tailwind CSS 4
- ESLint 9
- Zod 4
- Playwright (E2E) e `tsx --test` (unitários)

## Instalação e execução

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

### Scripts

```bash
npm run dev        # desenvolvimento
npm run lint       # ESLint
npm run build      # build de produção
npm run start      # executa build de produção
npm run test:unit  # testes unitários (tsx --test)
npm run test:e2e   # testes E2E Playwright
npm run test:e2e:ui
```

Validação de tipos:

```bash
npx tsc --noEmit
```

## Organização da formação

Formação com 13 módulos (M0–M12) e 31 aulas. Cada aula segue as 6 etapas:

1. **Aprender** — conceito, contexto e vocabulário.
2. **Compreender** — conexão entre teoria, prática e QA.
3. **Recordar** — recuperação ativa sem consulta.
4. **Praticar** — exercício guiado com feedback.
5. **Aplicar** — artefato/decisão em cenário realista.
6. **Demonstrar** — evidência de competência com justificativa.

### JavaScript e automação

- **M7.L1-L4**: fundamentos JS, arrays/objetos/funções, manipulação de dados, async/await/Promises/JSON/try-catch/import-export.
- **M7.L5**: Mocha, Chai e Supertest (execução externa; QA LAB fornece orientação).
- **M7.L6-L7**: Playwright básico e avançado (execução externa; QA LAB fornece orientação).
- **M8**: k6 e performance (execução externa).
- **M9**: CI/CD, gates, regressão, flaky tests e decisão de release.

## Prática e execução

- **Sandbox JavaScript (no QA LAB)**: blocos JS simples podem ser executados em Web Worker com captura de console/retorno, timeout e bloqueios básicos. Não é isolamento total de segurança; não substitui ambiente Node/navegador real.
- **Execução externa**: Mocha/Chai/Supertest, Playwright, k6, Git/CI e APIs reais dependem de ferramentas instaladas no ambiente do aluno. As aulas incluem orientação, comandos, resultado esperado e erros comuns; a execução real deve ser registrada como evidência.

## Laboratórios

A página **Laboratórios** possui 10 laboratórios com contexto, objetivo, pré-requisitos, ferramentas, instruções, artefatos esperados e critérios de avaliação. As entregas podem ser registradas como evidências, com avaliação heurística do texto — não como execução técnica validada automaticamente.

## Portfólio e evidências

O portfólio diferencia:

- **Resposta registrada / avaliação heurística**: feedback automático sobre texto/entrega; não comprova execução de ferramenta externa.
- **Execução informada**: aluno declara execução e fornece dados/evidência.
- **Evidência aguardando revisão**: registro aguardando validação independente.
- **Execução efetivamente verificada**: marcada pelo aluno somente com comando, resultado, evidência/referência e método de validação informados. O QA LAB não executa nem certifica automaticamente ferramentas externas.

Cada evidência externa deve registrar: artefato, competência, problema/cenário, ferramenta/ambiente, comando, resultado, evidência/referência e método de validação.

## Persistência e backup

- Estado local no navegador: `localStorage` (`qa-lab:state:v1`).
- Acessibilidade: `qa-lab:accessibility`.
- Configurações permitem exportar/importar backup JSON. Importação substitui o estado atual pelo backup validado.

## Acessibilidade

- Tema escuro e claro.
- Alto contraste (escuro/claro).
- Controles A− / A / A+.
- Navegação por teclado e foco visível.
- Identidade visual preservada: azul (aprendizagem), verde (acerto), laranja (atenção), vermelho (erro/revisão).

## Limitações conhecidas

- Persistência local: sem backend, autenticação ou sincronização multi-dispositivo.
- Avaliação de respostas é heurística/local e não substitui revisão humana.
- Sandbox JS usa Web Worker e bloqueios básicos, mas **não garante isolamento total**; não permite concluir que código malicioso é seguro.
- Mocha/Chai/Supertest/Playwright/k6/CI/CD não são executados automaticamente pelo QA LAB; dependem de execução externa.
- Cobertura E2E automatizada cobre fluxos críticos selecionados (smoke, sandbox, parte de portfólio), mas não cobre todos os cenários da plataforma.
- Conteúdo pedagógico e labs foram auditados e melhorados de forma incremental; ainda podem exigir revisão humana contínua.

## Aviso

Projeto pessoal de estudo. Não inserir dados sensíveis reais. Evidências e portfólio devem representar atividades reais realizadas pelo aluno.
