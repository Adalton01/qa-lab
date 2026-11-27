import type { AttemptFeedback, BaseActivity, CompetencyDimension, ReviewOutcome } from "@/types";

function outcomeFromScore(score: number): ReviewOutcome {
  if (score >= 0.75) return "acerto";
  if (score >= 0.4) return "parcial";
  return "erro";
}

function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

type DomainCheck = { label: string; ok: boolean; missingHint: string; weight?: number };

function hasAny(norm: string, patterns: Array<string | RegExp>): boolean {
  return patterns.some((p) => (typeof p === "string" ? norm.includes(p) : p.test(norm)));
}

function detectDomain(activity: BaseActivity, norm: string): DomainCheck[] {
  const prompt = normalize(activity.prompt + " " + activity.title + " " + (activity.context || ""));
  const checks: DomainCheck[] = [];
  const isCode = hasAny(prompt, ["codigo", "script", "javascript", "js", "mocha", "chai", "supertest", "playwright", "k6", "função", "funcao", "implemente", "escreva um", "automatiz"]);
  const isApi = hasAny(prompt, ["api", "http", "endpoint", "status", "postman", "swagger", "supertest", "request", "response"]);
  const isPlaywright = hasAny(prompt, ["playwright", "locator", "getbyrole", "e2e", "tohavetext", "tobevisible"]);
  const isK6 = hasAny(prompt, ["k6", "vus", "threshold", "p95", "p99", "stages", "load", "smoke", "stress", "spike", "soak"]);
  const isCicd = hasAny(prompt, ["ci/cd", "pipeline", "pull request", "merge", "deploy", "flaky", "gate"]);
  const isBug = hasAny(prompt, ["bug", "defeito", "evidencia", "passos", "reprodu"]);
  const isReq = hasAny(prompt, ["requisito", "criterio de aceite", "ambiguidade", "risco", "regra de negocio"]);

  if (isCode) {
    const codeLike = /```|`[^`]+`|\b(const|let|var|function|=>|return|import|export|describe\(|it\(|test\(|expect\(|await|async|console\.log|if\s*\(|for\s*\()/m.test(activity.prompt) || /```|`[^`]+`|\b(const|let|var|function|=>|return|import|export|describe\(|it\(|test\(|expect\(|await|async|console\.log|if\s*\(|for\s*\(|\.map\(|\.filter\()/m.test(norm);
    checks.push({ label: "Incluiu código ou estrutura técnica concreta", ok: codeLike, missingHint: "Inclua um trecho de código/estrutura (função, teste, script ou comando) quando o exercício pedir.", weight: 1.2 });
  }
  if (hasAny(prompt, ["javascript", "js", "variavel", "array", "objeto", "funcao", "map", "filter", "reduce"])) {
    checks.push({ label: "Tratou conceitos de JavaScript com precisão", ok: hasAny(norm, ["const", "let", "var", "array", "objeto", "funcao", "return", "map", "filter", "reduce", "async", "await", "promise", "json", "try", "catch", "=>"]), missingHint: "Mencione os recursos JS envolvidos (ex.: const/let, array/objeto, função, async/await, JSON) e o motivo de uso.", weight: 1 });
  }
  if (isApi) {
    checks.push({ label: "Considerou contrato HTTP/API", ok: hasAny(norm, ["status", "200", "201", "400", "401", "403", "404", "500", "header", "body", "json", "endpoint", "contrato", "request", "response", "get", "post", "put", "patch", "delete"]), missingHint: "Inclua método/status HTTP, contrato (body/header) e validação de regra de negócio.", weight: 1.1 });
  }
  if (isPlaywright) {
    checks.push({ label: "Usou boas práticas de Playwright", ok: hasAny(norm, ["getbyrole", "getbylabel", "getbytext", "locator", "await", "expect", "tobevisible", "tohavetext", "web-first", "auto-wait", "sincron"]), missingHint: "Cite locators acessíveis, await/asserções web-first e como evitar flakiness.", weight: 1.1 });
  }
  if (isK6) {
    checks.push({ label: "Abordou métricas/modelo de performance", ok: hasAny(norm, ["vus", "stages", "threshold", "checks", "p95", "p99", "latencia", "erro", "smoke", "load", "stress", "spike", "soak"]), missingHint: "Inclua tipo de teste, VUs/stages, checks/thresholds e interpretação de p95/p99/erros.", weight: 1.1 });
  }
  if (isCicd) {
    checks.push({ label: "Considerou qualidade no fluxo CI/CD", ok: hasAny(norm, ["pipeline", "ci", "cd", "pull request", "merge", "gate", "regress", "flaky", "evidencia", "deploy", "build"]), missingHint: "Explique gate de qualidade, evidências no PR/pipeline e decisão diante de falha/flaky.", weight: 1 });
  }
  if (isBug) {
    checks.push({ label: "Comunicou defeito com evidência", ok: hasAny(norm, ["passo", "reprodu", "esperado", "obtido", "eviden", "sever", "impact", "ambiente"]), missingHint: "Descreva passos, resultado esperado/obtido, evidência, severidade e impacto.", weight: 1 });
  }
  if (isReq) {
    checks.push({ label: "Analisou requisito com critério e risco", ok: hasAny(norm, ["criterio", "aceite", "ambig", "risco", "regra", "testavel", "clar"]), missingHint: "Aponte ambiguidade, risco, critério de aceite ou regra de negócio afetada.", weight: 1 });
  }
  return checks;
}

function getExpectedConcepts(activity: BaseActivity): string[] {
  const source = [activity.prompt, activity.title, activity.context || "", ...activity.rubric.map((r) => `${r.title} ${r.description}`)].join(" ");
  const norm = normalize(source);
  const concepts: string[] = [];
  const map: Array<[RegExp | string, string]> = [
    ["javascript", "JavaScript e seu papel na automação"],
    ["async", "async/await e comportamento assíncrono"],
    ["await", "uso correto de await"],
    ["promise", "Promises"],
    ["json", "JSON/serialização"],
    ["try", "tratamento de erro com try/catch"],
    ["map", "métodos de array (map/filter/find/reduce)"],
    ["playwright", "Playwright e testes E2E"],
    ["locator", "locators/seletores estáveis"],
    ["mocha", "estrutura de teste (Mocha/Jest-like)"],
    ["chai", "asserções (Chai/expect)"],
    ["supertest", "testes de API HTTP (Supertest)"],
    ["k6", "teste de performance com k6"],
    ["threshold", "checks/thresholds e critérios objetivos"],
    ["p95", "interpretação de latência p95/p99"],
    ["pipeline", "CI/CD e gates de qualidade"],
    ["status", "validação de status/resposta HTTP"],
    ["criterio", "critérios de aceite e evidências"],
  ];
  for (const [pat, label] of map) {
    if (hasAny(norm, [pat]) && !concepts.includes(label)) concepts.push(label);
  }
  return concepts.slice(0, 6);
}

export function evaluateTextResponse(activity: BaseActivity, response: string): AttemptFeedback {
  const text = (response || "").trim();
  const norm = normalize(text);
  const words = text ? text.split(/\s+/).length : 0;
  const promptNorm = normalize(activity.prompt + " " + activity.title);
  const asksForCode = hasAny(promptNorm, ["codigo", "script", "implemente", "escreva", "teste automatizado", "função", "funcao", "k6", "playwright", "mocha", "supertest"]);
  const domainChecks = detectDomain(activity, norm);
  const expected = getExpectedConcepts(activity);

  const genericKeywords = Array.from(new Set(normalize([activity.prompt, activity.title, activity.context || "", ...activity.rubric.map((r) => `${r.title} ${r.description}`)].join(" ")).match(/[a-z]{4,}/g) || []))
    .filter((w) => !["para","como","voce","qual","quais","descreva","explique","exemplo","sobre","nesta","deste","modulo","aula","seus","suas","deve","ficticio","ecommerce","rotina","usando","caso","depois","antes","onde"].includes(w))
    .slice(0, 16);
  const keywordHits = genericKeywords.filter((k) => norm.includes(k));

  const minWords = asksForCode ? 20 : 25;
  const lengthScore = Math.min(1, words / (asksForCode ? 35 : 45));
  const keywordScore = genericKeywords.length ? Math.min(1, keywordHits.length / Math.min(6, genericKeywords.length)) : 0.5;
  const domainScore = domainChecks.length ? domainChecks.filter((c) => c.ok).length / domainChecks.length : 0.5;
  const specificityScore = hasAny(norm, ["porque", "por que", "criterio", "eviden", "risco", "impacto", "esperado", "obtido", "exemplo", "cenario"]) ? 1 : 0.4;
  const rawScore = text ? (lengthScore * 0.25 + keywordScore * 0.2 + domainScore * 0.4 + specificityScore * 0.15) : 0;
  const score = Math.max(0, Math.min(1, rawScore));
  const outcome = text ? outcomeFromScore(score) : "erro";

  const correctPoints: string[] = [];
  const incorrectPoints: string[] = [];
  const missingPoints: string[] = [];
  const howToImprove: string[] = [];

  if (!text) {
    incorrectPoints.push("Nenhuma resposta foi enviada.");
  } else {
    if (words >= minWords) correctPoints.push("Você desenvolveu a resposta com nível de detalhe suficiente para análise.");
    else missingPoints.push(`A resposta está curta para o objetivo da atividade; desenvolva com mais detalhes (mínimo sugerido: ~${minWords} palavras ou um trecho completo).`);

    if (keywordHits.length >= 3) correctPoints.push("A resposta aborda termos e ideias centrais do enunciado.");
    else missingPoints.push("Faltam conceitos centrais do enunciado; releia o objetivo e responda ponto a ponto.");

    domainChecks.filter((c) => c.ok).forEach((c) => correctPoints.push(c.label));
    domainChecks.filter((c) => !c.ok).forEach((c) => missingPoints.push(c.missingHint));

    if (specificityScore >= 1) correctPoints.push("Você justificou decisões com critérios, evidências ou raciocínio.");
    else missingPoints.push("Explique o porquê das suas escolhas (critério, risco, evidência ou impacto).");

    if (asksForCode && !/```|`[^`]+`|\b(const|let|var|function|=>|return|import|export|describe\(|it\(|test\(|expect\(|await|async|console\.log)/m.test(text)) {
      incorrectPoints.push("O exercício pede código/estrutura técnica, mas a resposta não apresenta código suficiente.");
      howToImprove.push("Inclua um trecho de código legível (pode ser em bloco markdown) e explique o que cada parte faz.");
    }

    if (/sempre|nunca|impossivel|100%/.test(norm) && hasAny(promptNorm, ["risco", "teste", "qualidade", "automacao"])) {
      incorrectPoints.push("Evite afirmações absolutas; em QA, decisões dependem de risco, contexto e evidência.");
    }
  }

  howToImprove.push("Responda ponto a ponto o que o enunciado pede, conectando com o e-commerce fictício quando aplicável.");
  howToImprove.push("Inclua critérios verificáveis: resultado esperado/obtido, evidência, risco ou regra de negócio.");
  if (expected.length) howToImprove.push(`Conceitos para revisar/cobrir: ${expected.join(", ")}.`);
  if (outcome !== "acerto") howToImprove.push("Revise a etapa Aprender e tente novamente; use o feedback como checklist de melhoria.");

  const dimensionNotes: Partial<Record<CompetencyDimension, string>> = {};
  activity.rubric.forEach((r) => {
    const dim = r.dimension;
    const hasEvidence = domainChecks.some((c) => c.ok) || keywordHits.length >= 3;
    dimensionNotes[dim] = outcome === "acerto"
      ? `${r.title}: evidência adequada para esta dimensão.`
      : outcome === "parcial"
        ? `${r.title}: evidência parcial; ${hasEvidence ? "faltam detalhes/justificativas." : "resposta precisa abordar mais diretamente o critério."}`
        : `${r.title}: evidência insuficiente; retome o objetivo e apresente uma resposta completa.`;
  });

  const summary = !text
    ? "Nenhuma resposta foi enviada. Leia o enunciado e tente novamente com sua análise ou código."
    : outcome === "acerto"
      ? "Boa resposta: você cobriu os pontos principais do exercício com justificativa adequada."
      : outcome === "parcial"
        ? "Resposta parcial: há pontos corretos, mas ainda faltam elementos importantes para cumprir o objetivo."
        : "Resposta insuficiente para o objetivo. Use o feedback abaixo, ajuste e tente novamente.";

  return {
    summary,
    correctPoints: Array.from(new Set(correctPoints)).slice(0, 6),
    incorrectPoints: Array.from(new Set(incorrectPoints)).slice(0, 5),
    missingPoints: Array.from(new Set(missingPoints)).slice(0, 6),
    whyItMatters:
      "Em QA, a qualidade da resposta depende de clareza, evidência e decisão justificável. Em automação, isso inclui código compreensível, critérios verificáveis e interpretação correta do resultado.",
    howToImprove: Array.from(new Set(howToImprove)).slice(0, 6),
    reviewConcepts: [...expected, activity.title, ...activity.rubric.map((r) => r.title)].filter(Boolean).slice(0, 5),
    outcome,
    dimensionNotes,
    evaluatedAt: new Date().toISOString(),
  };
}
