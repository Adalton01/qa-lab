import type {
  AttemptFeedback,
  BaseActivity,
  CompetencyDimension,
  ReviewOutcome,
} from "@/types";

function outcomeFromScore(score: number): ReviewOutcome {
  if (score >= 0.75) return "acerto";
  if (score >= 0.4) return "parcial";
  return "erro";
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function hasAny(norm: string, patterns: Array<string | RegExp>): boolean {
  return patterns.some((p) =>
    typeof p === "string" ? norm.includes(p) : p.test(norm),
  );
}

type DomainCheck = {
  label: string;
  ok: boolean;
  missingHint: string;
  weight?: number;
};

function asksExplicitlyForCode(prompt: string): boolean {
  const normalizedPrompt = normalize(prompt);
  return /(?:\bc[oó]digo\b|\bscripts?\b|\bjavascript\b|\bimplemente\b|\bfun[cç][aã]o\b|\bteste[s]? automatizado[s]?\b|\bautomati(z|ze|za)[a-z]*\b|\bplaywright\b|\bmocha\b|\bchai\b|\bsupertest\b|\bk6\b|\blocators?\b|\bpytest\b|\bjunit\b|\bcypress\b)/.test(
    normalizedPrompt,
  );
}

function isCommunicationGuideActivity(activity: BaseActivity): boolean {
  const prompt = normalize(
    activity.prompt + " " + activity.title + " " + (activity.context || ""),
  );
  return /(?:guia de comunica[cç][aã]o|status.{0,40}impedimento.{0,40}risco|5 linhas)/.test(
    prompt,
  );
}

function detectDomain(activity: BaseActivity, norm: string): DomainCheck[] {
  const prompt = normalize(
    activity.prompt + " " + activity.title + " " + (activity.context || ""),
  );
  const checks: DomainCheck[] = [];
  if (isCommunicationGuideActivity(activity)) return checks;
  const isCode = asksExplicitlyForCode(
    activity.prompt + " " + activity.title + " " + (activity.context || ""),
  );
  const isApi = hasAny(prompt, [
    "api",
    "http",
    "endpoint",
    "status",
    "postman",
    "swagger",
    "supertest",
    "request",
    "response",
  ]);
  const isPlaywright = hasAny(prompt, [
    "playwright",
    "locator",
    "getbyrole",
    "e2e",
    "tohavetext",
    "tobevisible",
  ]);
  const isK6 = hasAny(prompt, [
    "k6",
    "vus",
    "threshold",
    "p95",
    "p99",
    "stages",
    "load",
    "smoke",
    "stress",
    "spike",
    "soak",
  ]);
  const isCicd = hasAny(prompt, [
    "ci/cd",
    "pipeline",
    "pull request",
    "merge",
    "deploy",
    "flaky",
    "gate",
  ]);
  const isBug = hasAny(prompt, [
    "bug",
    "defeito",
    "evidencia",
    "passos",
    "reprodu",
  ]);
  const isReq = hasAny(prompt, [
    "requisito",
    "criterio de aceite",
    "ambiguidade",
    "risco",
    "regra de negocio",
  ]);

  if (isCode) {
    const codeLike =
      /```|`[^`]+`|\b(const|let|var|function|=>|return|import|export|describe\(|it\(|test\(|expect\(|await|async|console\.log|if\s*\(|for\s*\()/m.test(
        activity.prompt,
      ) ||
      /```|`[^`]+`|\b(const|let|var|function|=>|return|import|export|describe\(|it\(|test\(|expect\(|await|async|console\.log|if\s*\(|for\s*\(|\.map\(|\.filter\()/m.test(
        norm,
      );
    checks.push({
      label: "Incluiu código ou estrutura técnica concreta",
      ok: codeLike,
      missingHint:
        "Inclua um trecho de código/estrutura (função, teste, script ou comando) quando o exercício pedir.",
      weight: 1.2,
    });
  }
  if (
    hasAny(prompt, [
      "javascript",
      "js",
      "variavel",
      "array",
      "objeto",
      "funcao",
      "map",
      "filter",
      "reduce",
    ])
  ) {
    checks.push({
      label: "Tratou conceitos de JavaScript com precisão",
      ok: hasAny(norm, [
        "const",
        "let",
        "var",
        "array",
        "objeto",
        "funcao",
        "return",
        "map",
        "filter",
        "reduce",
        "async",
        "await",
        "promise",
        "json",
        "try",
        "catch",
        "=>",
      ]),
      missingHint:
        "Mencione os recursos JS envolvidos (ex.: const/let, array/objeto, função, async/await, JSON) e o motivo de uso.",
      weight: 1,
    });
  }
  if (isApi) {
    checks.push({
      label: "Considerou contrato HTTP/API",
      ok: hasAny(norm, [
        "status",
        "200",
        "201",
        "400",
        "401",
        "403",
        "404",
        "500",
        "header",
        "body",
        "json",
        "endpoint",
        "contrato",
        "request",
        "response",
        "get",
        "post",
        "put",
        "patch",
        "delete",
      ]),
      missingHint:
        "Inclua método/status HTTP, contrato (body/header) e validação de regra de negócio.",
      weight: 1.1,
    });
  }
  if (isPlaywright) {
    checks.push({
      label: "Usou boas práticas de Playwright",
      ok: hasAny(norm, [
        "getbyrole",
        "getbylabel",
        "getbytext",
        "locator",
        "await",
        "expect",
        "tobevisible",
        "tohavetext",
        "web-first",
        "auto-wait",
        "sincron",
      ]),
      missingHint:
        "Cite locators acessíveis, await/asserções web-first e como evitar flakiness.",
      weight: 1.1,
    });
  }
  if (isK6) {
    checks.push({
      label: "Abordou métricas/modelo de performance",
      ok: hasAny(norm, [
        "vus",
        "stages",
        "threshold",
        "checks",
        "p95",
        "p99",
        "latencia",
        "erro",
        "smoke",
        "load",
        "stress",
        "spike",
        "soak",
      ]),
      missingHint:
        "Inclua tipo de teste, VUs/stages, checks/thresholds e interpretação de p95/p99/erros.",
      weight: 1.1,
    });
  }
  if (isCicd) {
    checks.push({
      label: "Considerou qualidade no fluxo CI/CD",
      ok: hasAny(norm, [
        "pipeline",
        "ci",
        "cd",
        "pull request",
        "merge",
        "gate",
        "regress",
        "flaky",
        "evidencia",
        "deploy",
        "build",
      ]),
      missingHint:
        "Explique gate de qualidade, evidências no PR/pipeline e decisão diante de falha/flaky.",
      weight: 1,
    });
  }
  if (isBug) {
    checks.push({
      label: "Comunicou defeito com evidência",
      ok: hasAny(norm, [
        "passo",
        "reprodu",
        "esperado",
        "obtido",
        "eviden",
        "sever",
        "impact",
        "ambiente",
      ]),
      missingHint:
        "Descreva passos, resultado esperado/obtido, evidência, severidade e impacto.",
      weight: 1,
    });
  }
  if (isReq) {
    checks.push({
      label: "Analisou requisito com critério e risco",
      ok: hasAny(norm, [
        "criterio",
        "aceite",
        "ambig",
        "risco",
        "regra",
        "testavel",
        "clar",
      ]),
      missingHint:
        "Aponte ambiguidade, risco, critério de aceite ou regra de negócio afetada.",
      weight: 1,
    });
  }
  return checks;
}

/* --------------------------------------------------------------------------
 * Extração e verificação de exigências do enunciado
 *
 * O objetivo é avaliar o que o enunciado efetivamente pede — não comparar
 * palavras-chave literais. Cada exigência deriva do texto do prompt e é
 * verificada na resposta com padrões amplos (sinônimos e variações).
 * ------------------------------------------------------------------------ */

type Requirement = {
  id: string;
  description: string; // o que o enunciado pede (exibido ao aluno)
  ok: boolean;
  feedbackWhenMissing: string; // o que fazer quando não atendida
};

function countListedItems(normAnswer: string, markers: RegExp[]): number {
  let max = 0;
  for (const marker of markers) {
    const matches = normAnswer.match(marker);
    if (matches && matches.length > max) max = matches.length;
  }
  return max;
}

function extractRequirements(
  activity: BaseActivity,
  normAnswer: string,
): Requirement[] {
  const promptNorm = normalize(activity.prompt + " " + activity.title);
  const reqs: Requirement[] = [];

  const isCommunicationGuide =
    /(?:guia de comunica[cç][aã]o|status.{0,40}impedimento.{0,40}risco|5 linhas)/.test(
      promptNorm,
    );
  if (isCommunicationGuide) {
    const lineCount = normAnswer
      .split(/\n/)
      .map((line) => line.trim())
      .filter(Boolean).length;
    reqs.push(
      {
        id: "status",
        description: "Informar claramente o status",
        ok: /(?:status|andamento|progresso|conclu[ií]do|feito|pendente|bloqueado)/.test(normAnswer),
        feedbackWhenMissing:
          "Informe o que já foi realizado e em que situação a atividade se encontra.",
      },
      {
        id: "impedimento",
        description: "Identificar o impedimento",
        ok: /(?:impedimento|bloqueio|bloqueado|depend[eê]ncia|dependencia|barra|obst[aá]culo)/.test(normAnswer),
        feedbackWhenMissing:
          "Descreva o impedimento que está afetando o trabalho, sem misturá-lo apenas com opinião.",
      },
      {
        id: "risco-impacto",
        description: "Apresentar o risco e seu impacto",
        ok: /(?:risco|impacto|amea[cç]a|consequ[eê]ncia|probabilidade|prioridade)/.test(normAnswer),
        feedbackWhenMissing:
          "Explique o risco ou impacto percebido e por que ele precisa ser acompanhado.",
      },
      {
        id: "proximo-passo",
        description: "Definir próxima ação e acompanhamento",
        ok: /(?:pr[oó]xim[oa] (?:a[cç][aã]o|passo)|a[cç][aã]o imediata|acompanhar|respons[aá]vel|encaminhar|validar|retomar|prazo|owner)/.test(normAnswer),
        feedbackWhenMissing:
          "Defina quem fará o próximo passo, o que será feito e como o acompanhamento será registrado.",
      },
      {
        id: "comunicacao-objetiva",
        description: "Produzir comunicação objetiva e organizada",
        ok: /(?:daily|reuni[aã]o|status|impedimento|risco|pr[oó]xim)/.test(normAnswer) &&
          normAnswer.length >= 80 &&
          normAnswer.split(/[.!?;]/).filter((sentence) => sentence.trim().length > 0).length >= 3,
        feedbackWhenMissing:
          "Organize o guia em frases curtas, objetivas e compreensíveis para uma daily ou reunião.",
      },
      {
        id: "cinco-linhas",
        description: "Respeitar o formato de cinco linhas",
        ok: lineCount === 5,
        feedbackWhenMissing:
          "Apresente o guia em exatamente cinco linhas, uma ideia clara por linha.",
      },
    );
    return reqs;
  }

  // Evidências de competência são avaliações narrativas. Situação, critério,
  // evidência, justificativa/risco e comunicação devem ser avaliados sem exigir artefatos técnicos.
  const isCompetencyEvidence =
    activity.stage === "demonstrar" &&
    (/(?:situa[cç][aã]o simulada|defender uma decis[aã]o|decis[aã]o de qualidade|crit[eé]rio usado|evid[eê]ncia e como comunicou)/.test(
      promptNorm,
    ));
  if (isCompetencyEvidence) {
    reqs.push({
      id: "situacao",
      description: "Apresentar a situação simulada",
      ok: /(?:situac[aã]o|cen[aá]rio|quando|contexto|caso|decidi|defendi|identifiquei|observei)/.test(normAnswer),
      feedbackWhenMissing:
        "Descreva o contexto da situação e a decisão ou posição de qualidade que precisou defender.",
    });
    reqs.push({
      id: "criterio-qualidade",
      description: "Indicar o critério de qualidade utilizado",
      ok: /(?:crit[eé]rio|aceite|requisito|regra|contrato|expectativa|defini[cç][aã]o de pronto)/.test(normAnswer),
      feedbackWhenMissing:
        "Informe claramente qual critério, regra ou definição orientou a decisão.",
    });
    reqs.push({
      id: "evidencia",
      description: "Apresentar evidências que sustentam a decisão",
      ok: /(?:evid[eê]ncia|resultado|dados?|log|captura|print|relat[oó]rio|registro|observa[cç][aã]o|teste|teste[s]? realizado[s]?)/.test(normAnswer),
      feedbackWhenMissing:
        "Inclua evidências verificáveis que sustentaram o julgamento: resultados, registros, dados ou observações.",
    });
    reqs.push({
      id: "justificativa-risco",
      description: "Justificar a decisão e analisar os riscos",
      ok: /(?:porque|por isso|por que|pois|motivo|justific|risco|impacto|consequ[eê]ncia|trade-?off|probabilidade|gravidade)/.test(normAnswer),
      feedbackWhenMissing:
        "Explique por que a decisão faz sentido e quais riscos, impactos ou trade-offs foram considerados.",
    });
    reqs.push({
      id: "comunicacao-time",
      description: "Explicar como comunicou a decisão ao time",
      ok: /(?:time|equipe|daily|reuni[aã]o|refinamento|stakeholder|comuniquei|comunic[aã]o|reportei|expliquei|apresentei|alinhamento)/.test(normAnswer),
      feedbackWhenMissing:
        "Mostre como levou a decisão ao time e como a justificativa foi comunicada.",
    });
    reqs.push({
      id: "coerencia-acoes",
      description: "Manter coerência entre situação, ações e resultado",
      ok: /(?:a[cç][aã]o|a[cç][oõ]es|pr[oó]ximo[s]? passo[s]?|optei|decidi|apliquei|propus|resultado|conclu|portanto|assim)/.test(normAnswer),
      feedbackWhenMissing:
        "Conecte as ações propostas ao resultado esperado e mantenha coerência entre situação, decisão e evidência.",
    });
  }

  // 1) "Diferença entre A e B" / "diferencie A e B" / "compare A e B"
  const diffMatch = promptNorm.match(
    /(?:diferen[cç]a|diferencie|comparar?|contraste)\s+(?:entre\s+)?[`'"]?([\w\s\-`'"]+?)[`'"]?\s+(?:e|vs\.?|versus|e o|e a)\s+([\w\s\-`'"]+?)(?:[.,;?!]|$|\s+d[aeo]\s)/,
  );
  if (diffMatch) {
    const clean = (s: string) =>
      s
        .replace(/[`'"\u201c\u201d\u2019]/g, "")
        .trim()
        .split(/\s+/)
        .slice(-3)
        .join(" ");
    const a = clean(diffMatch[1]);
    const b = clean(diffMatch[2]);
    const aWords = a.split(/\s+/).filter((w) => w.length > 3);
    const bWords = b.split(/\s+/).filter((w) => w.length > 3);
    // O essencial é a resposta distinguir os conceitos. Isso pode ocorrer por:
    // (a) marcador de contraste ("enquanto", "já", "vai além", "diferente de"…); ou
    // (b) definições paralelas ("Testar é X; atuar é Y."), onde cada conceito está
    //     definido em sentença própria com cópula definicional (é/são/significa/serve).
    //     Frases que apenas MENCIONAM os dois conceitos ("X e Y são importantes")
    //     não contam como distinção — evita falso positivo.
    // normAnswer já passou por normalize (acentos removidos) — padrões sem acento.
    const sentences = normAnswer
      .split(/(?:[.!?;]|$)/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const hasDef = (s: string, words: string[]) =>
      words.some((w) => s.includes(w)) &&
      /\b(?:e|sao|significa|serve|consiste|envolve|implica)\b/.test(s);
    // Definições paralelas: cada conceito definido em sentença PRÓPRIA e distinta.
    // A mesma frase citando os dois conceitos ("X e Y são importantes") não é distinção.
    const defA = sentences.find((s) => hasDef(s, aWords));
    const defB =
      defA !== undefined &&
      sentences.some((s) => s !== defA && hasDef(s, bWords));
    const parallelDefs = defA !== undefined && defB;
    const contrasted =
      /(?:enquanto|ja\s|vai\s+alem|alem\s+de|diferente\s+de|diferente\s+entre|diferem|distin|nao\s+e|ao\s+contrario|por\s+sua\s+vez|significa|serve\s+para|foco\b|objetivo\b|enfase|mais\s+que)/.test(
        normAnswer,
      ) || parallelDefs;
    reqs.push({
      id: "diferenca",
      description: `Explicar a diferença entre "${a}" e "${b}"`,
      ok: contrasted,
      feedbackWhenMissing:
        'Os dois conceitos aparecem, mas a resposta não explicita a distinção. Use marcadores de contraste ("enquanto…", "já…", "diferente de…") e diga o que muda na prática.',
    });
  }

  // 2) "dê um exemplo" / "cite um exemplo" / "com um exemplo" — exige exemplo contextualizado
  const asksExample =
    /(?:d[êe]|apresente|cite|d|traga|escreva)\s+(?:um\s+)?(?:exemplo|situa[cç][ãa]o)|com\s+um\s+exemplo|exemplo\s+(?:concreto|no|do|aplicado)/.test(
      promptNorm,
    );
  if (asksExample) {
    const hasExample =
      /(?:por\s+exemplo|exemplo:|exemplo\s+é|imagine|suponha|considere|cenário|cenario|situa[cç][ãa]o|caso\s+real|por\s+ex:|ex\.|ex\.:|quando\s+.*ent[ãa]o)/.test(
        normAnswer,
      );
    reqs.push({
      id: "exemplo",
      description: "Incluir um exemplo aplicado",
      ok: hasExample,
      feedbackWhenMissing:
        'O enunciado pede um exemplo. Inclua um caso concreto ("por exemplo…", "imagine que…") para mostrar o conceito em ação.',
    });
  }

  // 3) "no e-commerce fictício" / "e-commerce fictício" — exige contexto do e-commerce
  const asksEcommerce = /e-?commerce/.test(promptNorm);
  if (asksEcommerce) {
    const addressed =
      /e-?commerce|loja|produto|carrinho|checkout|compra|cliente|estoque|cupom|pagamento|pedido|catálogo|catalogo|frete|desconto/.test(
        normAnswer,
      );
    reqs.push({
      id: "ecommerce",
      description: "Aplicar a resposta ao e-commerce fictício",
      ok: addressed,
      feedbackWhenMissing:
        "Conecte o raciocínio ao e-commerce fictício (ex.: checkout, cupom, estoque, cliente VIP) — a aplicação em contexto é parte do critério.",
    });
  }

  // 4) "antes da implementação" / "prevenção" — exige abordagem preventiva
  const asksPrevention =
    /(?:antes\s+(?:da\s+)?(?:implementa[cç][ãa]o|desenvolvimento|c[óo]digo)|prevenir|preven[cç][ãa]o|shift\s*left|antecipar)/.test(
      promptNorm,
    );
  if (asksPrevention) {
    const addressed =
      /(?:antes\s+(?:de|da|do)|refinamento|planejar|planejamento|planej|crit[ée]rio|criterio|esclare|riscos?|revisar|revisão|revisao|spec|requisito|design|modelagem|reunia|cerim|alinhamento|antecipar?|prevenir|preven)/.test(
        normAnswer,
      );
    reqs.push({
      id: "prevencao",
      description: "Mostrar prevenção/atuação antes da implementação",
      ok: addressed,
      feedbackWhenMissing:
        "Mostre como o problema seria evitado antes de o código existir (ex.: refinamento, critérios de aceite claros, perguntas no planning).",
    });
  }

  // 5) "justifique" / "explique por quê" — exige justificativa
  const asksJustification =
    /justific|explique\s+(?:o\s+)?por\s*qu[êe]|por\s+que\s+(?:você|voce|isso|cada)|argumente|fundament/.test(
      promptNorm,
    );
  if (asksJustification) {
    const justified =
      /(?:porque|por\s+que|pois|motivo|raz[ãa]o|assim\s+garante|assim\s+evita|garant|evitar?|reduz|minimiz|protege|assegur|impacto|risco|consequ[êe]ncia)/.test(
        normAnswer,
      );
    reqs.push({
      id: "justificativa",
      description: "Justificar a decisão/ponto de vista",
      ok: justified,
      feedbackWhenMissing:
        'Justifique com o motivo ("porque…", "pois assim evita…") — decisão sem justificativa não demonstra raciocínio.',
    });
  }

  // 6) "liste N" / "cite N" / "N perguntas" / "N riscos" — exige contagem mínima
  const listMatch = promptNorm.match(
    /(?:liste|cite|apresente|indique|descreva|monte|crie|escreva|identifique|sugira|pr[óo]ximos\s+passos)\s+(\d+)\s+([\wà-ú]+)/,
  );
  if (listMatch) {
    const wanted = Number(listMatch[1]);
    const hasList =
      countListedItems(normAnswer, [
        /\b(?:\d+[\)\.\-]|\d+\s*[-–])\s/g,
        /(?:^|\n)\s*[-•*]\s/g,
        /(?:^|\n)\s*\d+\.\s/g,
      ]) >= wanted ||
      countListedItems(normAnswer, [
        /\b(?:primeiro|segundo|terceiro|quarto|quinto|sexto|s[ée]timo|oitavo)\b/g,
      ]) >= wanted;
    reqs.push({
      id: `lista-${wanted}`,
      description: `Apresentar pelo menos ${wanted} itens (o enunciado pede ${wanted})`,
      ok: hasList,
      feedbackWhenMissing: `O enunciado pede ${wanted} item(ns). Numere ou use marcadores de lista para ficar explícito.`,
    });
  }

  // 7) "passos" / "etapas" — exige sequência estruturada
  const asksSteps =
    /\b(?:passos?|etapas?|passo\s+a\s+passo|sequ[êe]ncia)\b/.test(promptNorm);
  if (asksSteps) {
    const hasSteps =
      countListedItems(normAnswer, [
        /(?:^|\n)\s*(?:\d+\.|[-•*])\s/g,
        /\b(?:1[°º]?|2[°º]?|3[°º]?|primeiro|segundo|terceiro)\b/g,
      ]) >= 2;
    reqs.push({
      id: "passos",
      description: "Apresentar passos/etapas organizados",
      ok: hasSteps,
      feedbackWhenMissing:
        "Organize a resposta em passos numerados ou marcados — a sequência faz parte do que está sendo avaliado.",
    });
  }

  // 8) "monte/crie/escreva um(a) X" com artefato nomeado no enunciado (ex.: bug report, caso de teste, Test Charter)
  const artifact = promptNorm.match(
    /(?:monte|crie|escreva|elabore|produza|redija|descreva)\s+(?:um|uma|o|a)\s+([\wà-ú]+(?:\s+de\s+[\wà-ú]+)?)/,
  );
  if (artifact) {
    const name = artifact[1];
    const nameWords = name.split(/\s+/).filter((w) => w.length > 3);
    const present =
      nameWords.some((w) => normAnswer.includes(w)) ||
      /(?:t[íi]tulo|pr[ée]-?condi|passo|esperado|obtido|ambiente|evid[êe]ncia|criterio|aceite)/.test(
        normAnswer,
      );
    reqs.push({
      id: "artefato",
      description: `Produzir o artefato pedido (${name})`,
      ok: present,
      feedbackWhenMissing: `O enunciado pede um "${name}". Estruture a resposta como esse artefato (com as seções típicas dele, quando fizer sentido).`,
    });
  }

  return reqs;
}

/* --------------------------------------------------------------------------
 * Pontuação e feedback
 * ------------------------------------------------------------------------ */

const GENERIC_IMPROVE = [
  "Responda ponto a ponto o que o enunciado pede, conectando com o e-commerce fictício quando aplicável.",
  "Inclua critérios verificáveis: resultado esperado/obtido, evidência, risco ou regra de negócio.",
];

export function evaluateTextResponse(
  activity: BaseActivity,
  response: string,
): AttemptFeedback {
  const text = (response || "").trim();
  const norm = normalize(text);
  const words = text ? text.split(/\s+/).length : 0;
  const promptNorm = normalize(activity.prompt + " " + activity.title);
  const asksForCode = asksExplicitlyForCode(promptNorm);
  const domainChecks = detectDomain(activity, norm);
  const requirements = extractRequirements(activity, norm);

  // Conceitos esperados — usados para "conceitos para revisar", não para pontuar vocabulário.
  const expected = getExpectedConcepts(activity);

  const tooShort = words < (asksForCode ? 12 : 15);
  const fulfilled = requirements.filter((r) => r.ok).length;
  const total = requirements.length;

  // Sem heurísticas de domínio aplicáveis (aulas de soft skill), o score deriva
  // apenas das exigências do enunciado — não penalizar por ausência de checks.
  const domainScore = domainChecks.length
    ? domainChecks.filter((c) => c.ok).length / domainChecks.length
    : 1;
  const reqScore = total > 0 ? fulfilled / total : 1;

  // Resultado derivado de: exigências do enunciado (peso principal) + domínio técnico.
  // Comprimento só entra como guarda trivial ("resposta de 1 palavra não é análise").
  let rawScore = tooShort
    ? Math.min(0.35, reqScore * 0.5)
    : 0.55 * reqScore + 0.45 * domainScore;
  // Coerência: se falta critério explícito do enunciado, nunca "acerto".
  if (total > 0 && fulfilled < total) rawScore = Math.min(rawScore, 0.7);
  const score = Math.max(0, Math.min(1, rawScore));
  const outcome: ReviewOutcome = !text ? "erro" : outcomeFromScore(score);

  const correctPoints: string[] = [];
  const incorrectPoints: string[] = [];
  const missingPoints: string[] = [];
  const observations: string[] = [];
  const howToImprove: string[] = [];

  if (!text) {
    incorrectPoints.push("Nenhuma resposta foi enviada.");
  } else {
    // Exigências do enunciado — feedback específico por critério.
    requirements
      .filter((r) => r.ok)
      .forEach((r) =>
        correctPoints.push(`Critério atendido: ${r.description}.`),
      );
    requirements
      .filter((r) => !r.ok)
      .forEach((r) => {
        missingPoints.push(`${r.description} — ${r.feedbackWhenMissing}`);
      });

    // Checks de domínio técnico.
    domainChecks
      .filter((c) => c.ok)
      .forEach((c) => correctPoints.push(c.label));
    domainChecks
      .filter((c) => !c.ok)
      .forEach((c) => missingPoints.push(c.missingHint));

    if (tooShort) {
      missingPoints.push(
        `A resposta está muito curta para análise (${words} palavra(s)); desenvolva o raciocínio com mais detalhe.`,
      );
    }

    if (
      asksForCode &&
      !/```|`[^`]+`|\b(const|let|var|function|=>|return|import|export|describe\(|it\(|test\(|expect\(|await|async|console\.log)/m.test(
        text,
      )
    ) {
      incorrectPoints.push(
        "O exercício pede código/estrutura técnica, mas a resposta não apresenta código suficiente.",
      );
      howToImprove.push(
        "Inclua um trecho de código legível (pode ser em bloco markdown) e explique o que cada parte faz.",
      );
    }

    if (
      /sempre|nunca|impossivel|100%/.test(norm) &&
      hasAny(promptNorm, ["risco", "teste", "qualidade", "automacao"])
    ) {
      incorrectPoints.push(
        "Evite afirmações absolutas; em QA, decisões dependem de risco, contexto e evidência.",
      );
    }

    // Observação neutra (nunca na seção de deficiências).
    if (missingPoints.length === 0 && incorrectPoints.length === 0) {
      observations.push(
        "Nenhum ponto crítico adicional foi identificado automaticamente nesta tentativa.",
      );
    }
  }

  // Orientação de melhoria: específica primeiro, genérica como fallback.
  const communicationGuideActivity = isCommunicationGuideActivity(activity);
  if (communicationGuideActivity) {
    howToImprove.push(
      "Para ir além: transforme o guia em uma atualização de 5 linhas que destaque responsável, prazo e como a equipe acompanhará o risco.",
    );
  } else if (outcome === "acerto") {
    if (requirements.some((r) => r.id === "ecommerce")) {
      howToImprove.push(
        "Para ir além: descreva como validaria a mesma ideia no checkout do e-commerce (ex.: cupom + pagamento em dinheiro) e qual evidência registrar.",
      );
    } else {
      howToImprove.push(
        "Para ir além: transforme o raciocínio em um artefato ou evidência verificável (checklist, caso de teste, matriz de risco).",
      );
    }
  }
  if (!communicationGuideActivity) howToImprove.push(...GENERIC_IMPROVE);
  if (
    outcome !== "acerto" &&
    !communicationGuideActivity &&
    howToImprove.length === GENERIC_IMPROVE.length
  ) {
    howToImprove.push(
      "Revise a etapa Aprender e tente novamente; use o feedback como checklist de melhoria.",
    );
  }

  const dimensionNotes: Partial<Record<CompetencyDimension, string>> = {};
  activity.rubric.forEach((r) => {
    const dim = r.dimension;
    const hasEvidence =
      domainChecks.some((c) => c.ok) || (total > 0 && fulfilled > 0);
    dimensionNotes[dim] =
      outcome === "acerto"
        ? `${r.title}: evidência adequada para esta dimensão.`
        : outcome === "parcial"
          ? `${r.title}: evidência parcial; ${hasEvidence ? "faltam detalhes/justificativas." : "resposta precisa abordar mais diretamente o critério."}`
          : `${r.title}: evidência insuficiente; retome o objetivo e apresente uma resposta completa.`;
  });

  const summary = !text
    ? communicationGuideActivity
      ? "Nenhuma resposta foi enviada. Leia o enunciado e produza o guia solicitado."
      : "Nenhuma resposta foi enviada. Leia o enunciado e tente novamente com sua análise ou código."
    : outcome === "acerto"
      ? "Boa resposta: você cobriu os pontos principais do exercício com justificativa adequada."
      : outcome === "parcial"
        ? total > 0 && fulfilled < total
          ? `Resposta parcial: ${total - fulfilled} de ${total} critério(s) do enunciado ficaram sem cobertura (veja os itens abaixo).`
          : "Resposta parcial: há pontos corretos, mas ainda faltam elementos importantes para cumprir o objetivo."
        : "Resposta insuficiente para o objetivo. Use o feedback abaixo, ajuste e tente novamente.";

  return {
    summary,
    correctPoints: Array.from(new Set(correctPoints)).slice(0, 8),
    incorrectPoints: Array.from(new Set(incorrectPoints)).slice(0, 5),
    missingPoints: Array.from(new Set(missingPoints)).slice(0, 8),
    observations: observations.length ? observations : undefined,
    whyItMatters:
      "Em QA, a qualidade da resposta depende de clareza, evidência e decisão justificável. Em automação, isso inclui código compreensível, critérios verificáveis e interpretação correta do resultado.",
    howToImprove: Array.from(new Set(howToImprove)).slice(0, 6),
    reviewConcepts: [
      ...expected,
      activity.title,
      ...activity.rubric.map((r) => r.title),
    ]
      .filter(Boolean)
      .slice(0, 5),
    outcome,
    dimensionNotes,
    evaluatedAt: new Date().toISOString(),
  };
}

function getExpectedConcepts(activity: BaseActivity): string[] {
  const source = [
    activity.prompt,
    activity.title,
    activity.context || "",
    ...activity.rubric.map((r) => `${r.title} ${r.description}`),
  ].join(" ");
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
