import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTextResponse } from "../../src/lib/evaluation/evaluate";
import type { BaseActivity } from "../../src/types";

// Atividade Compreender do M0.L1 (a do relatório do usuário) — enunciado real da plataforma.
const m0Comp: BaseActivity = {
  id: "m0-l1-a-comp",
  stage: "compreender",
  type: "comparacao",
  title: "Compreensão aplicada",
  prompt:
    "Explique, com suas palavras, a diferença entre 'testar' e 'atuar com qualidade'. Dê um exemplo no e-commerce fictício em que o QA pode prevenir um problema antes da implementação.",
  rubric: [
    {
      id: "r1",
      title: "Conhecimento",
      description: "Explica conceitos e critérios com precisão adequada.",
      dimension: "conhecimento",
      indicators: [],
    },
    {
      id: "r2",
      title: "Comunicação",
      description: "Comunica com clareza, estrutura e evidências.",
      dimension: "comunicacao",
      indicators: [],
    },
  ],
  requiresResponse: true,
  allowMultipleAttempts: true,
};

test("1. resposta completa contempla todos os critérios → acerto com pontos específicos", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é executar verificações para detectar defeitos em algo já construído. Atuar com qualidade vai além: é prevenir problemas antes de existirem, participando do refinamento e esclarecendo critérios. Por exemplo, no e-commerce fictício, antes da implementação da regra de desconto em dinheiro, o QA questiona no refinamento se o desconto acumula com cupons e valida os critérios de aceite — prevenindo retrabalho.",
  );
  assert.equal(fb.outcome, "acerto");
  assert.ok(fb.correctPoints.length >= 2);
  assert.equal(fb.missingPoints.length, 0);
  assert.equal(fb.incorrectPoints.length, 0);
  // Sem deficiências: a mensagem neutra vai para a seção Observações (nunca na de erros).
  assert.ok(
    fb.observations &&
      fb.observations.some((o) => /nenhum ponto crítico/i.test(o)),
  );
});

test("2. resposta parcial que deixa critério obrigatório de fora → parcial com feedback específico", () => {
  const fb = evaluateTextResponse(
      m0Comp,
      "Testar é executar verificações para detectar defeitos. Atuar com qualidade é diferente: envolve prevenir, colaborar e comunicar riscos com evidências. Já o e-commerce fictício é o contexto da formação.",
    ),
    _ = undefined;
  void _;
  // A resposta diferencia os dois conceitos, mas não traz exemplo concreto de prevenção.
  assert.equal(fb.outcome, "parcial");
  assert.ok(fb.missingPoints.length > 0, "deve haver deficiência identificada");
  assert.match(fb.summary || "", /critério\(s\) do enunciado/);
  // O feedback precisa apontar especificamente o que falta.
  assert.ok(
    fb.missingPoints.join(" ").match(/exemplo/i),
    `esperado feedback sobre exemplo, recebi: ${fb.missingPoints.join(" | ")}`,
  );
});

test("3. resposta genérica que não responde ao enunciado → erro ou parcial baixo", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Concordo, qualidade é muito importante para o time e para o produto final.",
  );
  assert.notEqual(fb.outcome, "acerto");
  assert.ok(fb.missingPoints.length > 0);
});

test("4. resposta correta com palavras diferentes da rubrica não é penalizada", () => {
  // Sinônimos: "conferir/validar" em vez de "testar", "não deixar o erro chegar ao código"
  // em vez de "prevenir antes da implementação", "loja online" em vez de "e-commerce".
  const fb = evaluateTextResponse(
    m0Comp,
    "Conferir é rodar checks e ver se algo quebrou. Já atuar com qualidade é evitar que o erro chegue a existir: no refinamento, o QA levanta riscos e alinha critérios. Na loja online fictícia, imagine que o cupom de 10% no pagamento em dinheiro não deixou claro se acumula com cupom de cliente VIP — perguntar isso antes de o dev codar evita retrabalho depois.",
  );
  assert.equal(
    fb.outcome,
    "acerto",
    `outcome=${fb.outcome}; missing=${fb.missingPoints.join("|")}`,
  );
});

test("5. resposta com evidências e exemplos práticos recebe reconhecimento específico", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é verificar comportamento construído; atuar com qualidade é prevenir defeitos no processo. Por exemplo, no e-commerce fictício, no refinamento do cupom, o QA pergunta 'cupom acumula com desconto à vista?' e registra a decisão como critério de aceite — evidência disso é a história refinada com regras claras antes da sprint começar.",
  );
  assert.equal(fb.outcome, "acerto");
  const all = fb.correctPoints.join(" ");
  assert.match(all, /Critério atendido/i);
  assert.match(all, /exemplo/i);
});

test("6. nenhum problema identificado → observação neutra, nunca como deficiência", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é executar verificações para detectar defeitos em algo já construído. Atuar com qualidade é prevenir problemas, participando do refinamento e esclarecendo critérios. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA valida se o desconto acumula com VIP e registra critérios de aceite verificáveis — prevenindo retrabalho.",
  );
  assert.equal(fb.outcome, "acerto");
  assert.equal(fb.missingPoints.length, 0);
  assert.equal(fb.incorrectPoints.length, 0);
  // Sem deficiências: a mensagem neutra vai para a seção Observações (nunca na de erros).
  assert.ok(
    fb.observations &&
      fb.observations.some((o) => /nenhum ponto crítico/i.test(o)),
  );
});

test("7. feedback coerente com o resultado (parcial → sempre aponta o que falta)", () => {
  const partial = evaluateTextResponse(
    m0Comp,
    "Testar é executar verificações. Atuar com qualidade é prevenir. Exemplo: no e-commerce fictício, revisar a regra do cupom antes do desenvolvimento.",
  );
  if (partial.outcome === "parcial") {
    assert.ok(
      partial.missingPoints.length > 0,
      "resultado parcial sem nenhum ponto faltante é incoerente",
    );
    assert.match(partial.summary, /parcial/i);
  }
  const erro = evaluateTextResponse(m0Comp, "ok");
  assert.equal(erro.outcome, "erro");
  assert.ok(erro.missingPoints.length > 0 || erro.incorrectPoints.length > 0);
});

/* ---------------------------------------------------------------------------
 * Reconhecimento de contraste (diferença entre conceitos) — M0.L1
 * ------------------------------------------------------------------------- */

function diferencaNaoAtendida(fb: ReturnType<typeof evaluateTextResponse>): boolean {
  return fb.missingPoints.some((p) => /diferen/i.test(p));
}

test("contraste 1 — dois-pontos: 'vai além:' é reconhecido", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é verificar se algo já construído funciona; atuar com qualidade vai além: é prevenir problemas. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra no refinamento.",
  );
  assert.equal(fb.outcome, "acerto");
  assert.ok(!diferencaNaoAtendida(fb), `diferença não reconhecida: ${fb.missingPoints.join("|")}`);
});

test("contraste 2 — 'enquanto' é reconhecido", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar identifica falhas, enquanto atuar com qualidade também busca prevenir problemas. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra no refinamento.",
  );
  assert.equal(fb.outcome, "acerto");
  assert.ok(!diferencaNaoAtendida(fb));
});

test("contraste 3 — 'diferente de' é reconhecido", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é diferente de atuar com qualidade, pois o segundo envolve prevenção desde o início. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra no refinamento.",
  );
  assert.equal(fb.outcome, "acerto");
  assert.ok(!diferencaNaoAtendida(fb));
});

test("contraste 4 — acentuação: funciona com e sem acento (normalização NFD)", () => {
  // Com acentos ("vai além:", "não é", "já"): normalizados para "alem", "nao", "ja".
  const comAcento = evaluateTextResponse(
    m0Comp,
    "Testar é verificar; atuar com qualidade já vai além: é prevenir problemas desde o refinamento. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra.",
  );
  assert.ok(!diferencaNaoAtendida(comAcento), comAcento.missingPoints.join("|"));
  // Sem acentos: o mesmo texto sem qualquer acentuação.
  const semAcento = evaluateTextResponse(
    m0Comp,
    "Testar e verificar; atuar com qualidade ja vai alem: e prevenir problemas desde o refinamento. Por exemplo, no e-commerce ficticio, antes da implementacao do cupom, o QA esclarece a regra.",
  );
  assert.ok(!diferencaNaoAtendida(semAcento), semAcento.missingPoints.join("|"));
});

test("contraste 5 — conceitos entre aspas são reconhecidos", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    '"Testar" é verificar o que já foi construído; "atuar com qualidade" é prevenir desde o refinamento. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra.',
  );
  assert.equal(fb.outcome, "acerto");
  assert.ok(!diferencaNaoAtendida(fb));
});

test("contraste 6 — falso positivo: mencionar os dois conceitos sem distinguir não aprova", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar e atuar com qualidade são coisas importantes. O e-commerce fictício é o contexto da formação.",
  );
  assert.notEqual(fb.outcome, "acerto");
  assert.ok(
    diferencaNaoAtendida(fb),
    "resposta sem distinção real não deve receber o critério de diferença",
  );
});

/* ---------------------------------------------------------------------------
 * Exibição do feedback — Regras 1–3 da especificação
 * Verificadas no nível do contrato de dados que a UI consome:
 * a UI oculta a seção de deficiências quando as duas listas estão vazias.
 * ------------------------------------------------------------------------- */

function hasDeficiencies(fb: ReturnType<typeof evaluateTextResponse>): boolean {
  return fb.incorrectPoints.length > 0 || fb.missingPoints.length > 0;
}

test("exibição 1 — resposta correta sem pontos negativos: seção de incorreções seria ocultada", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é executar verificações para detectar defeitos em algo já construído. Atuar com qualidade vai além: é prevenir problemas antes de existirem, participando do refinamento e esclarecendo critérios. Por exemplo, no e-commerce fictício, antes da implementação da regra de desconto em dinheiro, o QA questiona no refinamento se o desconto acumula com cupons e valida os critérios de aceite — prevenindo retrabalho.",
  );
  assert.equal(fb.outcome, "acerto");
  assert.ok(!hasDeficiencies(fb), "seção de incorreções deve ficar oculta quando não há deficiências");
  // A observação neutra (se houver) fica em campo próprio, nunca nas listas de erro.
  assert.ok(
    !JSON.stringify({ i: fb.incorrectPoints, m: fb.missingPoints }).match(/nenhum ponto crítico/i),
  );
});

test("exibição 2 — resposta parcial: seção exibida somente com critérios realmente incompletos", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é executar verificações para detectar defeitos. Atuar com qualidade é diferente: envolve prevenir, colaborar e comunicar riscos com evidências. Já o e-commerce fictício é o contexto da formação.",
  );
  assert.equal(fb.outcome, "parcial");
  assert.ok(hasDeficiencies(fb), "parcial deve exibir a seção com o que falta");
  // Cada deficiência explica o critério faltante e como melhorar (Regra 2).
  for (const p of fb.missingPoints) {
    assert.ok(p.length > 20, `deficiência deve ser explicativa, não vazia: "${p}"`);
  }
});

test("exibição 3 — resposta incorreta: seção exibida com as falhas identificadas", () => {
  const fb = evaluateTextResponse(m0Comp, "ok");
  assert.equal(fb.outcome, "erro");
  assert.ok(hasDeficiencies(fb));
});

test("exibição 4 — sugestões de aprofundamento ficam separadas das falhas", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é executar verificações para detectar defeitos em algo já construído. Atuar com qualidade vai além: é prevenir problemas antes de existirem, participando do refinamento e esclarecendo critérios. Por exemplo, no e-commerce fictício, antes da implementação da regra de desconto em dinheiro, o QA questiona no refinamento se o desconto acumula com cupons e valida os critérios de aceite — prevenindo retrabalho.",
  );
  assert.equal(fb.outcome, "acerto");
  // Sugestões de aprofundamento vivem em howToImprove, nunca em missing/incorrect.
  assert.ok(fb.howToImprove.length > 0, "sugestões de aprofundamento existem");
  const sugestao = fb.howToImprove[0];
  assert.ok(
    /Para ir além/i.test(sugestao) || /transforme|descreva/i.test(sugestao),
    `sugestão opcional, não obrigatória: "${sugestao}"`,
  );
  assert.ok(!hasDeficiencies(fb), "sugestão não pode ser classificada como falha");
});

test("exibição 5 — ausência de críticas: nenhuma mensagem de fallback como deficiência", () => {
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é verificar o comportamento construído; atuar com qualidade é prevenir desde o refinamento. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra no refinamento e registra critérios de aceite verificáveis.",
  );
  assert.equal(fb.outcome, "acerto");
  assert.ok(!hasDeficiencies(fb));
  // O texto neutro, quando existe, pertence a observations — não a incorreto/incompleto.
  if (fb.observations) {
    assert.ok(fb.observations.some((o) => /nenhum ponto crítico/i.test(o)));
  }
});

test("exibição 6 — feedback sem listas de deficiências não quebra o contrato da UI", () => {
  // Contrato consumido pela renderização: listas sempre arrays (mesmo vazias),
  // observations ausente (undefined) quando não há o que observar.
  const fb = evaluateTextResponse(
    m0Comp,
    "Testar é verificar se algo construído funciona; atuar com qualidade vai além: é prevenir problemas. Por exemplo, no e-commerce fictício, antes da implementação do cupom, o QA esclarece a regra no refinamento.",
  );
  assert.ok(Array.isArray(fb.incorrectPoints));
  assert.ok(Array.isArray(fb.missingPoints));
  assert.ok(Array.isArray(fb.correctPoints));
  assert.ok(Array.isArray(fb.howToImprove));
  assert.ok(fb.observations === undefined || Array.isArray(fb.observations));
});
