import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { getLessonsByModule } from "@/content/curriculum";
import { modules } from "@/content/modules";
import { referencePeople } from "@/content/referencePeople";

function modulesForPerson(personId: string) {
  return modules
    .filter((mod) => {
      const intro = (mod.intro?.references ?? mod.references ?? []).some((r) => r.personIds?.includes(personId));
      const lessons = getLessonsByModule(mod.id);
      const lessonRefMatch = lessons.some((lesson) => (lesson.references ?? []).some((r) => r.personIds?.includes(personId)));
      return intro || lessonRefMatch;
    })
    .map((m) => ({ id: m.id, title: m.title }));
}

export default function ReferenciasPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-purple">Formação</p>
        <h1 className="text-3xl font-bold text-text-primary">Pessoas de referência</h1>
        <p className="max-w-4xl text-text-secondary">
          Este espaço reúne especialistas cujas obras e contribuições ajudam a fundamentar a metodologia, o pensamento crítico e a prática profissional ensinados no QA LAB. As pessoas de referência não substituem a bibliografia da aula: elas orientam a perspectiva de aprendizagem, enquanto as referências bibliográficas registram obras, normas e documentações consultáveis.
        </p>
      </header>

      <Alert tone="complementary" title="Como ler esta seção">
        Os perfis abaixo apresentam contribuições, conceitos e aplicações práticas com cautela. Quando um conceito é usado nas aulas, a referência bibliográfica correspondente é indicada no conteúdo. Não atribuímos citações, obras ou ideias sem base verificável.
      </Alert>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-lg font-semibold text-text-primary">Pessoas de referência</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Especialistas, autores e praticantes que influenciam a forma de pensar qualidade, testes, investigação, colaboração e estratégia.
          </p>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold text-text-primary">Referências bibliográficas</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Livros, normas, guias e documentações oficiais citados nas aulas e módulos. Elas aparecem com identificação de obra, autoria, edição/versão e, quando disponível, link confiável.
          </p>
        </Card>
      </section>

      <section className="space-y-4">
        {referencePeople.map((person) => {
          const mods = modulesForPerson(person.id);
          return (
            <Card key={person.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-text-primary">{person.name}</h2>
                  <p className="text-sm text-text-secondary">{person.role}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {mods.length > 0 ? <Badge tone="blue">{mods.length} módulo(s) relacionado(s)</Badge> : <Badge tone="neutral">Referência transversal</Badge>}
                </div>
              </div>

              <p className="text-sm text-text-secondary">{person.whyItMatters}</p>

              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Contribuições</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text-secondary">
                    {person.contributions.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Conceitos-chave e aplicação no QA LAB</h3>
                  <ul className="mt-2 space-y-2 text-sm text-text-secondary">
                    {person.keyConcepts.map((kc) => (
                      <li key={kc.concept} className="rounded-md border border-border-subtle bg-surface-elevated px-3 py-2">
                        <p className="font-medium text-text-primary">{kc.concept}</p>
                        <p className="mt-1">{kc.qaLabApplication}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-text-primary">Por que importa para a formação</h3>
                <p className="mt-2 text-sm text-text-secondary">As contribuições deste especialista são usadas como referência conceitual e prática quando conectadas às aulas, exercícios e simulações do QA LAB, sempre com indicação da fonte bibliográfica ou material correspondente.</p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-text-primary">Materiais confiáveis para consulta</h3>
                <ul className="mt-2 space-y-2 text-sm text-text-secondary">
                  {person.materials.map((material) => (
                    <li key={material.id} className="rounded-md border border-border-subtle bg-surface-elevated px-3 py-2">
                      <p className="font-medium text-text-primary">{material.label}</p>
                      <p>
                        {material.authors?.length ? `${material.authors.join(", ")}. ` : ""}
                        {material.publisher ? `${material.publisher}. ` : ""}
                        {material.year ? `${material.year}. ` : ""}
                        {material.edition ? `${material.edition}. ` : ""}
                        {material.detail ?? ""}
                      </p>
                      {material.url ? (
                        <a href={material.url} target="_blank" rel="noopener noreferrer" className="text-accent-blue underline underline-offset-2">
                          Consultar fonte
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>

              {mods.length > 0 ? (
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Onde aparece na formação</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {mods.map((mod) => (
                      <Link key={mod.id} href={`/formacao/${mod.id}`} className="rounded-md border border-border-subtle px-3 py-1.5 text-sm text-accent-blue hover:bg-surface-elevated">
                        Módulo {mod.id} — {mod.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {person.cautionNote ? (
                <Alert tone="warning" title="Nota de cautela">
                  {person.cautionNote}
                </Alert>
              ) : null}
            </Card>
          );
        })}
      </section>
    </div>
  );
}

