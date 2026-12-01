import type { ReferencePerson } from "@/types";

export const referencePeople: ReferencePerson[] = [
  {
    id: "james-bach",
    name: "James Bach",
    role: "Consultor e educador em testes de software",
    areas: ["Testes exploratórios", "Pensamento crítico", "Heurísticas de teste", "Aprendizagem em contexto"],
    contributions: [
      "Divulgou e sistematizou práticas de testes exploratórios, enfatizando aprendizagem, investigação e adaptação durante a execução.",
      "Contribuiu para discussões sobre testes baseados em habilidade, contexto e julgamento profissional, em contraste com abordagens puramente roteirizadas.",
      "Coautor da obra 'Lessons Learned in Software Testing', voltada a lições práticas de testes.",
    ],
    keyConcepts: [
      { concept: "Teste exploratório", qaLabApplication: "Sessões com charter, notas, hipóteses, evidências e reporte de achados no e-commerce fictício." },
      { concept: "Aprendizagem durante o teste", qaLabApplication: "Ajustar o plano conforme novas informações surgem durante a execução e documentar decisões." },
      { concept: "Heurísticas e julgamento", qaLabApplication: "Usar heurísticas para gerar ideias de teste, priorizar riscos e justificar cobertura." },
    ],
    whyItMatters: "Ajuda o aluno a entender que testar não é apenas seguir roteiro: envolve investigar, pensar criticamente e tomar decisões com base em evidências.",
    materials: [
      { id: "bach-satisfice-exploratory", label: "Exploratory Testing Explained", kind: "site", source: "OUTRA", authors: ["James Bach"], url: "https://www.satisfice.com/exploratory-testing", detail: "Material introdutório sobre testes exploratórios no site Satisfice.", verified: true, personIds: ["james-bach"] },
      { id: "lessons-learned", label: "Lessons Learned in Software Testing", kind: "livro", source: "OUTRA", authors: ["Cem Kaner", "James Bach", "Bret Pettichord"], year: "2001", publisher: "Wiley", detail: "Livro de lições práticas sobre testes de software. Consultar edição/publicação para detalhes bibliográficos completos.", verified: true, personIds: ["cem-kaner", "james-bach", "bret-pettichord"] },
    ],
    cautionNote: "Usar como referência conceitual. Não atribuir citações literais sem consultar a obra/material original.",
    verified: true,
  },
  {
    id: "michael-bolton",
    name: "Michael Bolton",
    role: "Consultor e educador em testes de software",
    areas: ["Testes investigativos", "Pensamento crítico", "Heurísticas e oráculos", "Comunicação de evidências"],
    contributions: [
      "Contribui para a distinção entre checagem e teste investigativo, enfatizando observação, interpretação e evidências.",
      "Promove o uso de heurísticas, oráculos e pensamento crítico na avaliação de produto e risco.",
      "Produz materiais sobre prática de testes, comunicação de problemas e raciocínio profissional.",
    ],
    keyConcepts: [
      { concept: "Teste investigativo e evidências", qaLabApplication: "Registrar observações, dados, hipóteses e limites ao investigar defeitos no checkout/carrinho." },
      { concept: "Oráculos e heurísticas", qaLabApplication: "Justificar por que um comportamento é um problema, comparando com requisitos, expectativas, consistência e risco." },
      { concept: "Comunicação clara de problemas", qaLabApplication: "Escrever bug reports com evidência, impacto e passos reproduzíveis, sem conclusões vagas." },
    ],
    whyItMatters: "Reforça que QA precisa explicar o que observou, por que isso importa e qual evidência sustenta a conclusão.",
    materials: [
      { id: "bolton-developsense", label: "DevelopSense — Blog e materiais", kind: "site", source: "OUTRA", authors: ["Michael Bolton"], url: "https://developsense.com/", detail: "Materiais sobre testes, pensamento crítico e prática profissional.", verified: true, personIds: ["michael-bolton"] },
    ],
    cautionNote: "Referenciar conceitos com precisão e evitar simplificações. Consultar o material original antes de atribuir termos específicos.",
    verified: true,
  },
  {
    id: "lisa-crispin",
    name: "Lisa Crispin",
    role: "Autora e praticante em testes ágeis e qualidade",
    areas: ["Agile Testing", "Colaboração em equipe", "Qualidade contínua", "Estratégia de testes em contextos ágeis"],
    contributions: [
      "Coautora de obras sobre Agile Testing, abordando colaboração entre desenvolvimento, produto e QA.",
      "Contribui para a visão de qualidade como responsabilidade compartilhada em times ágeis.",
      "Ajuda a conectar práticas de teste com entrega contínua, feedback e valor para o negócio.",
    ],
    keyConcepts: [
      { concept: "Qualidade no time ágil", qaLabApplication: "Participar de refinamento, planning e review com perguntas de risco, critério de aceite e testabilidade." },
      { concept: "Colaboração contínua", qaLabApplication: "Comunicar riscos e evidências a PO/dev, não apenas ao final do ciclo." },
      { concept: "Equilíbrio entre tipos de teste", qaLabApplication: "Planejar testes manuais, exploratórios, API e automatizados conforme risco e contexto da sprint." },
    ],
    whyItMatters: "Apoia o aluno a atuar como QA em times ágeis, colaborando cedo e conectando testes ao fluxo de entrega.",
    materials: [
      { id: "agile-testing", label: "Agile Testing", kind: "livro", source: "OUTRA", authors: ["Lisa Crispin", "Janet Gregory"], publisher: "Addison-Wesley", detail: "Obra de referência sobre testes e qualidade em times ágeis. Consultar edição específica para detalhes completos.", verified: true, personIds: ["lisa-crispin", "janet-gregory"] },
    ],
    cautionNote: "Não atribuir à obra conteúdos não confirmados; consultar edição original para citações e capítulos.",
    verified: true,
  },
  {
    id: "janet-gregory",
    name: "Janet Gregory",
    role: "Autora e consultora em qualidade ágil",
    areas: ["Agile Testing", "Qualidade contínua", "Colaboração", "Melhoria de processo"],
    contributions: [
      "Coautora de obras sobre Agile Testing, com foco em práticas colaborativas e qualidade em desenvolvimento ágil.",
      "Contribui para a visão de que testes e qualidade devem estar integrados ao processo de entrega.",
    ],
    keyConcepts: [
      { concept: "Qualidade integrada ao fluxo", qaLabApplication: "Incluir critérios de qualidade em refinamento, DoR/DoD e validação de release." },
      { concept: "Feedback contínuo", qaLabApplication: "Usar evidências de teste para apoiar decisões de sprint e release." },
    ],
    whyItMatters: "Complementa a perspectiva de Agile Testing, reforçando colaboração e integração de qualidade ao longo do ciclo.",
    materials: [
      { id: "agile-testing-jg", label: "Agile Testing", kind: "livro", source: "OUTRA", authors: ["Lisa Crispin", "Janet Gregory"], publisher: "Addison-Wesley", detail: "Obra de referência sobre testes e qualidade em times ágeis. Consultar edição específica.", verified: true, personIds: ["lisa-crispin", "janet-gregory"] },
    ],
    cautionNote: "Perfil resumido com base em coautoria/publicação conhecida. Verificar biografia detalhada em fontes oficiais antes de expandir.",
    verified: true,
  },
  {
    id: "cem-kaner",
    name: "Cem Kaner",
    role: "Professor, autor e pesquisador em testes de software",
    areas: ["Fundamentos de testes", "Técnicas de teste", "Pensamento crítico", "Avaliação de qualidade"],
    contributions: [
      "Coautor de 'Testing Computer Software', obra clássica sobre prática e técnicas de testes.",
      "Coautor de 'Lessons Learned in Software Testing', com lições práticas sobre contexto e julgamento em testes.",
      "Contribui para discussões sobre ética, pensamento crítico e avaliação responsável em testes.",
    ],
    keyConcepts: [
      { concept: "Fundamentos e técnicas de teste", qaLabApplication: "Selecionar técnicas adequadas ao risco, contexto e objetivo do teste no e-commerce fictício." },
      { concept: "Contexto e julgamento", qaLabApplication: "Justificar por que um teste foi priorizado e quais riscos ele cobre ou deixa fora." },
      { concept: "Lições práticas", qaLabApplication: "Aprender com evidências, falhas e limitações do teste, registrando decisões e lacunas." },
    ],
    whyItMatters: "Oferece base conceitual e prática para o aluno sair de execução mecânica e desenvolver julgamento profissional.",
    materials: [
      { id: "testing-computer-software", label: "Testing Computer Software", kind: "livro", source: "OUTRA", authors: ["Cem Kaner", "Jack Falk", "Hung Quoc Nguyen"], publisher: "Wiley", detail: "Obra clássica sobre testes de software. Consultar edição para detalhes completos.", verified: true, personIds: ["cem-kaner"] },
      { id: "lessons-learned-ck", label: "Lessons Learned in Software Testing", kind: "livro", source: "OUTRA", authors: ["Cem Kaner", "James Bach", "Bret Pettichord"], year: "2001", publisher: "Wiley", detail: "Lições práticas de testes. Consultar edição/publicação.", verified: true, personIds: ["cem-kaner", "james-bach", "bret-pettichord"] },
    ],
    cautionNote: "Evitar atribuir citações diretas sem consultar a obra original. Usar como referência de conceito e prática.",
    verified: true,
  },
  {
    id: "bret-pettichord",
    name: "Bret Pettichord",
    role: "Consultor e autor em testes de software",
    areas: ["Testes de software", "Automação", "Prática profissional"],
    contributions: [
      "Coautor de 'Lessons Learned in Software Testing', contribuindo com lições práticas sobre testes.",
      "Participou de discussões relevantes sobre prática e automação de testes na comunidade.",
    ],
    keyConcepts: [
      { concept: "Lições práticas de teste", qaLabApplication: "Registrar aprendizados de execução, falhas e decisões para melhorar a próxima iteração." },
    ],
    whyItMatters: "Reforça a importância de aprender com a prática e documentar lições aplicáveis ao trabalho de QA.",
    materials: [
      { id: "lessons-learned-bp", label: "Lessons Learned in Software Testing", kind: "livro", source: "OUTRA", authors: ["Cem Kaner", "James Bach", "Bret Pettichord"], year: "2001", publisher: "Wiley", detail: "Lições práticas de testes. Consultar edição/publicação.", verified: true, personIds: ["cem-kaner", "james-bach", "bret-pettichord"] },
    ],
    cautionNote: "Perfil mínimo baseado em coautoria conhecida. Expandir apenas com fontes verificáveis.",
    verified: true,
  },
  {
    id: "rex-black",
    name: "Rex Black",
    role: "Consultor, autor e educador em testes e gestão de qualidade",
    areas: ["Gestão de testes", "Processos de teste", "Planejamento", "Certificação ISTQB"],
    contributions: [
      "Autor de obras amplamente usadas sobre gestão, processos e prática de testes.",
      "Contribui para a difusão de práticas estruturadas de planejamento, monitoramento e comunicação de testes.",
      "Atuou na comunidade relacionada a certificações e formação em testes de software.",
    ],
    keyConcepts: [
      { concept: "Planejamento e gestão de testes", qaLabApplication: "Definir escopo, risco, prioridades, critérios de entrada/saída e evidências de teste." },
      { concept: "Comunicação de status e risco", qaLabApplication: "Reportar qualidade com dados, riscos residuais e recomendação clara." },
      { concept: "Processo e rastreabilidade", qaLabApplication: "Conectar requisitos, casos, execução, defeitos e evidências." },
    ],
    whyItMatters: "Ajuda o aluno a estruturar o trabalho de QA com planejamento, rastreabilidade e comunicação profissional.",
    materials: [
      { id: "rex-black-books", label: "Obras de Rex Black sobre testes e gestão de qualidade", kind: "livro", source: "OUTRA", authors: ["Rex Black"], detail: "Referência geral a obras do autor sobre gestão e processos de teste. Recomenda-se citar a edição/título específico ao usar em aula.", verified: true, personIds: ["rex-black"] },
    ],
    cautionNote: "Cadastro genérico proposital: ao integrar em aula específica, preferir título/edição exata da obra utilizada.",
    verified: true,
  },
];

export function getReferencePerson(id: string): ReferencePerson | undefined {
  return referencePeople.find((p) => p.id === id);
}

export function getReferencePeopleByIds(ids: string[]): ReferencePerson[] {
  return ids.map((id) => getReferencePerson(id)).filter((p): p is ReferencePerson => Boolean(p));
}
