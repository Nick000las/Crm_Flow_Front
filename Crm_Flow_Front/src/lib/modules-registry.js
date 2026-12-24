/**
 * @file A página casa pelo caminho exato ou por um prefixo de `ativoEm`. Casar por prefixo do
 * próprio `path` não serve: `/crm` acenderia em `/crm/campos`.
 */
import {
  Activity,
  ArrowRightLeft,
  BellRing,
  Building2,
  ChartColumn,
  ClipboardList,
  Construction,
  ContactRound,
  Cpu,
  FileCheck2,
  FileText,
  HandCoins,
  Inbox,
  KanbanSquare,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  LineChart,
  ListChecks,
  MailQuestion,
  MessageCircle,
  MessagesSquare,
  Package,
  PackagePlus,
  Repeat,
  Settings,
  Settings2,
  SlidersHorizontal,
  Tags,
  TicketPercent,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';

import { PAPEIS_ALERTAS, ROTA_ALERTAS } from '@/modules/alertas/lib/alertas';
import {
  PORTAO_ASSINATURAS,
  PORTAO_REGRAS,
  ROTAS_ASSINATURAS,
} from '@/modules/assinaturas/lib/assinaturas';
import {
  ATENDIMENTO_FEATURES,
  MODULO_ATENDIMENTO,
  PAPEIS_CANAIS,
  ROTAS_ATENDIMENTO,
} from '@/modules/atendimento/constants';
import { PAPEIS_DO_INBOX } from '@/modules/atendimento/inbox/constants';
import { CRM_FEATURES, PAPEIS_GESTAO } from '@/modules/crm/constants';
import { SECOES_CONFIGURACOES } from '@/modules/crm/lib/secoes-configuracoes';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import {
  MODULO_FINANCEIRO,
  PAPEIS_FINANCEIRO,
  ROTAS_FINANCEIRO,
} from '@/modules/financeiro/lib/financeiro';

import { moduloVisivel, paginaVisivel } from './acesso';

/**
 * Fonte única de verdade da navegação. O Rail (nível 1) e a Sidebar
 * (nível 2) leem daqui — nenhum dos dois fixa rota ou rótulo no JSX.
 *
 * @typedef {Object} ModulePage
 * @property {string} key
 * @property {string} label
 * @property {string} path
 * @property {import('lucide-react').LucideIcon} [icon]
 * @property {readonly string[]} [roles] papéis que veem a página; omitido = todos
 * @property {string | readonly string[]} [feature] feature flag(s) que liberam a
 *   página (todas); omitido = sempre. Ver `podeVer`.
 * @property {readonly { pronta?: boolean }[]} [secoes] subseções com papel/flag
 *   próprios; a página só aparece se alguma for visível (`paginaVisivel`)
 * @property {readonly string[]} [ativoEm] prefixos extras em que a página
 *   conta como ativa (ex.: Leads em `/crm/leads/:id`)
 *
 * @typedef {Object} ModuleEntry
 * @property {string} key
 * @property {string} [moduleKey] chave do módulo contratável no back (`tenant_modules`)
 * @property {string} label
 * @property {string} [subtitle]
 * @property {import('lucide-react').LucideIcon} icon
 * @property {string} path
 * @property {ModulePage[]} pages
 */

/** @type {ModuleEntry[]} */
const MODULES = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    subtitle: 'Visão executiva',
    icon: LayoutDashboard,
    path: '/dashboard',
    pages: [{ key: 'overview', label: 'Visão geral', path: '/dashboard', icon: Activity }],
  },
  {
    key: 'kanban',
    label: 'Kanban',
    subtitle: 'Quadros e fluxos',
    icon: KanbanSquare,
    path: '/kanban',
    pages: [
      {
        key: 'workspace',
        label: 'Quadros disponíveis',
        path: '/kanban',
        icon: LayoutGrid,
        ativoEm: ['/kanban/pipeline'],
      },
      {
        key: 'boards',
        label: 'Gerenciar quadros',
        path: '/kanban/quadros',
        icon: SlidersHorizontal,
        roles: ['DONO', 'MASTER'],
      },
    ],
  },
  {
    key: 'crm',
    moduleKey: 'crm',
    label: 'CRM',
    subtitle: 'Gestão comercial',
    icon: ContactRound,
    path: '/crm',
    pages: [
      {
        key: 'leads',
        label: 'Leads',
        path: '/crm',
        icon: Users,
        ativoEm: ['/crm/leads', '/crm/importar'],
      },
      {
        key: 'forecast',
        label: 'Forecast',
        path: ROTAS_CRM.FORECAST,
        icon: TrendingUp,
        // Todos os papéis; o que cada um vê muda pela permissão de campo.
        feature: CRM_FEATURES.FORECAST,
        ativoEm: [ROTAS_CRM.FORECAST],
      },
      {
        key: 'formularios',
        label: 'Formulários',
        path: ROTAS_CRM.FORMULARIOS,
        icon: ClipboardList,
        roles: PAPEIS_GESTAO,
        feature: CRM_FEATURES.FORMULARIOS,
        ativoEm: [ROTAS_CRM.FORMULARIOS],
      },
      {
        key: 'triagem-de-emails',
        label: 'Triagem de e-mails',
        path: ROTAS_CRM.TRIAGEM_DE_EMAILS,
        icon: MailQuestion,
        roles: ['DONO'],
        feature: CRM_FEATURES.EMAIL,
        foraDoSuporte: true,
        ativoEm: [ROTAS_CRM.TRIAGEM_DE_EMAILS],
      },
      {
        key: 'configuracoes',
        label: 'Configurações',
        // A página leva à primeira subseção visível.
        path: '/crm/configuracoes',
        icon: Settings2,
        ativoEm: ['/crm/configuracoes'],
        // O papel vale por subseção (OPERADOR edita só o próprio layout).
        secoes: SECOES_CONFIGURACOES,
      },
    ],
  },
  {
    key: 'atendimento',
    moduleKey: MODULO_ATENDIMENTO,
    label: 'Atendimento',
    subtitle: 'Canais e IA',
    icon: MessagesSquare,
    path: ROTAS_ATENDIMENTO.RAIZ,
    pages: [
      {
        // Caixa de entrada: a equipe (MASTER, DONO, OPERADOR) com a flag do inbox, como o back.
        key: 'inbox',
        label: 'Inbox',
        path: ROTAS_ATENDIMENTO.INBOX,
        icon: Inbox,
        roles: PAPEIS_DO_INBOX,
        feature: ATENDIMENTO_FEATURES.INBOX,
      },
      {
        key: 'canais',
        label: 'Canais do WhatsApp',
        path: ROTAS_ATENDIMENTO.CANAIS,
        icon: MessageCircle,
        roles: PAPEIS_CANAIS,
        feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP,
      },
      {
        key: 'uso-ia',
        label: 'Uso de IA',
        path: ROTAS_ATENDIMENTO.USO_IA,
        icon: Cpu,
        roles: PAPEIS_CANAIS,
        feature: ATENDIMENTO_FEATURES.IA,
      },
      {
        key: 'templates',
        label: 'Templates',
        path: ROTAS_ATENDIMENTO.TEMPLATES,
        icon: FileText,
        roles: PAPEIS_CANAIS,
        feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP,
      },
      {
        key: 'configuracoes-atendimento',
        label: 'Configurações',
        // A página leva à primeira seção; o segmento `:secao` fica na URL.
        path: ROTAS_ATENDIMENTO.CONFIGURACOES,
        icon: Settings2,
        roles: PAPEIS_CANAIS,
        // As seções são todas do bot: a mesma flag das rotas do back (G01, C11).
        feature: ATENDIMENTO_FEATURES.IA,
        ativoEm: [ROTAS_ATENDIMENTO.CONFIGURACOES],
      },
    ],
  },
  {
    // M7.1: contratável e só do DONO (o OPERADOR recebe 403 em todas as rotas).
    key: 'financeiro',
    moduleKey: MODULO_FINANCEIRO,
    // Sessão de suporte só vê o financeiro se o DONO concedeu (M4, 20/12).
    moduloSensivel: MODULO_FINANCEIRO,
    label: 'Financeiro',
    subtitle: 'Contas e caixa',
    icon: Wallet,
    path: ROTAS_FINANCEIRO.RAIZ,
    pages: [
      {
        key: 'lancamentos',
        label: 'Lançamentos',
        path: ROTAS_FINANCEIRO.LANCAMENTOS,
        icon: ListChecks,
        roles: PAPEIS_FINANCEIRO,
      },
      {
        key: 'fluxo',
        label: 'Fluxo de caixa',
        path: ROTAS_FINANCEIRO.FLUXO,
        icon: LineChart,
        roles: PAPEIS_FINANCEIRO,
      },
      {
        key: 'contas',
        label: 'Contas',
        path: ROTAS_FINANCEIRO.CONTAS,
        icon: Landmark,
        roles: PAPEIS_FINANCEIRO,
      },
      {
        key: 'conciliacao',
        label: 'Conciliação',
        path: ROTAS_FINANCEIRO.CONCILIACAO,
        icon: FileCheck2,
        roles: PAPEIS_FINANCEIRO,
      },
      {
        key: 'comissoes',
        label: 'Comissões',
        path: ROTAS_FINANCEIRO.COMISSOES,
        icon: HandCoins,
        roles: PAPEIS_FINANCEIRO,
      },
      {
        key: 'categorias',
        label: 'Categorias',
        path: ROTAS_FINANCEIRO.CATEGORIAS,
        icon: Tags,
        roles: PAPEIS_FINANCEIRO,
      },
    ],
  },
  {
    // M9.1: uso interno da Matiz; só a empresa da plataforma contrata.
    ...PORTAO_ASSINATURAS,
    key: 'assinaturas',
    label: 'Assinaturas',
    subtitle: 'Clientes e planos',
    icon: Repeat,
    path: ROTAS_ASSINATURAS.RAIZ,
    pages: [
      {
        key: 'assinaturas',
        label: 'Assinaturas',
        path: ROTAS_ASSINATURAS.ASSINATURAS,
        icon: Repeat,
        ativoEm: [ROTAS_ASSINATURAS.ASSINATURAS],
      },
      {
        key: 'clientes',
        label: 'Clientes',
        path: ROTAS_ASSINATURAS.CLIENTES,
        icon: Building2,
        ativoEm: [ROTAS_ASSINATURAS.CLIENTES],
      },
      {
        key: 'a-migrar',
        label: 'A migrar',
        path: ROTAS_ASSINATURAS.MIGRACAO,
        icon: ArrowRightLeft,
      },
      { key: 'planos', label: 'Planos', path: ROTAS_ASSINATURAS.PLANOS, icon: Package },
      { key: 'addons', label: 'Add-ons', path: ROTAS_ASSINATURAS.ADDONS, icon: PackagePlus },
      { key: 'cupons', label: 'Cupons', path: ROTAS_ASSINATURAS.CUPONS, icon: TicketPercent },
      { key: 'notas', label: 'Notas fiscais', path: ROTAS_ASSINATURAS.NOTAS, icon: FileText },
      { key: 'metricas', label: 'Métricas', path: ROTAS_ASSINATURAS.METRICAS, icon: ChartColumn },
      {
        ...PORTAO_REGRAS,
        key: 'regras-das-assinaturas',
        label: 'Regras',
        path: ROTAS_ASSINATURAS.REGRAS,
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    // M8.3: do core (sem módulo contratável); os tipos disponíveis vêm do back.
    key: 'alertas',
    label: 'Alertas',
    subtitle: 'Avisos para a equipe',
    icon: BellRing,
    path: ROTA_ALERTAS,
    pages: [
      {
        key: 'alertas',
        label: 'Alertas',
        path: ROTA_ALERTAS,
        icon: BellRing,
        roles: PAPEIS_ALERTAS,
      },
    ],
  },
];

/**
 * Itens fixos do rodapé da barra lateral. Configurações não é um módulo de trabalho:
 * não tem hierarquia de páginas e não compete com Dashboard/CRM pela
 * atenção — fica ancorada embaixo, separada.
 *
 * @type {Omit<ModuleEntry, 'pages'>[]}
 */
export const UTILITY_ITEMS = [
  {
    key: 'configuracoes',
    label: 'Minha conta',
    icon: Settings,
    path: '/configuracoes',
  },
];

/** Ícone dos módulos ainda sem feature. */
export const PLACEHOLDER_ICON = Construction;

/**
 * Módulos e páginas que o usuário pode ver, já filtrados por `podeVer`.
 *
 * @param {Parameters<typeof podeVer>[1]} user
 * @returns {ModuleEntry[]}
 */
export function modulosVisiveis(user) {
  // Módulo sem página visível some: nada de ícone que leva a lugar nenhum.
  return MODULES.filter((entry) => moduloVisivel(entry, user)).map((entry) => ({
    ...entry,
    pages: entry.pages.filter((page) => paginaVisivel(page, user)),
  }));
}

/**
 * A página está entre as visíveis?
 *
 * @param {ModuleEntry[]} modules o resultado de `modulosVisiveis`
 * @param {readonly [string, string] | null} pagina `[chave do módulo, chave da página]`
 */
export function temPaginaVisivel(modules, pagina) {
  const [moduleKey, pageKey] = pagina ?? [];

  return modules.some(
    (entry) => entry.key === moduleKey && entry.pages.some((page) => page.key === pageKey),
  );
}

/**
 * A página casa pelo caminho exato ou por um prefixo de `ativoEm`. Casar por
 * prefixo do próprio `path` não serve: `/crm` acenderia em `/crm/campos`.
 *
 * @param {ModulePage} page
 * @param {string} pathname
 */
export function isPageActive(page, pathname) {
  return (
    pathname === page.path || (page.ativoEm ?? []).some((prefixo) => pathname.startsWith(prefixo))
  );
}

/**
 * @param {string} pathname
 * @param {ModuleEntry[]} [modules]
 */
export function findActiveModule(pathname, modules = MODULES) {
  return modules.find((entry) => pathname.startsWith(entry.path)) ?? null;
}
