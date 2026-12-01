import {
  BookOpen,
  BriefcaseBusiness,
  FlaskConical,
  Gauge,
  GraduationCap,
  LayoutDashboard,
  LibraryBig,
  MessageSquareQuote,
  RotateCcw,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "Visão geral, continuidade e próximos passos.",
  },
  {
    href: "/formacao",
    label: "Minha formação",
    icon: GraduationCap,
    description: "Módulos, unidades, aulas e dependências.",
  },
  {
    href: "/formacao/referencias",
    label: "Pessoas de referência",
    icon: Users,
    description: "Especialistas, fontes confiáveis e aplicação no QA LAB.",
  },
  {
    href: "/simulacao",
    label: "Simulação profissional",
    icon: BriefcaseBusiness,
    description: "Demandas, sprints e rotina de um QA.",
  },
  {
    href: "/laboratorios",
    label: "Laboratórios",
    icon: FlaskConical,
    description: "Exercícios guiados e prática aplicada.",
  },
  {
    href: "/progresso",
    label: "Meu progresso",
    icon: Gauge,
    description: "Competências, evidências e evolução real.",
  },
  {
    href: "/portfolio",
    label: "Meu portfólio",
    icon: BookOpen,
    description: "Artefatos profissionais produzidos ao longo da formação.",
  },
  {
    href: "/entrevistas",
    label: "Entrevistas",
    icon: MessageSquareQuote,
    description: "Preparação técnica, comportamental e simulações.",
  },
  {
    href: "/glossario",
    label: "Glossário",
    icon: LibraryBig,
    description: "Termos técnicos com explicação contextual em português.",
  },
  {
    href: "/revisoes",
    label: "Revisões",
    icon: RotateCcw,
    description: "Recuperação ativa e revisões espaçadas pendentes.",
  },
  {
    href: "/configuracoes",
    label: "Configurações",
    icon: Settings,
    description: "Preferências de acessibilidade, dados e ambiente.",
  },
];
