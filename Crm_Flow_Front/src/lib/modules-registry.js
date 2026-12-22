/**
 * @file A página casa pelo caminho exato ou por um prefixo de `ativoEm`. Casar por prefixo do
 * próprio `path` não serve: `/crm` acenderia em `/crm/campos`.
 */
import {
  Activity,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  Construction,
  ContactRound,
  Cpu,
  FileText,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  LayoutGrid,
  MessageCircle,
  MessagesSquare,
  Settings,
  Settings2,
  SlidersHorizontal,
  Tags,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';

import {
  AGENDA_FEATURES,
  MODULO_AGENDA,
  PAPEIS_QUE_VEEM_A_AGENDA,
  ROTAS_AGENDA,
} from '@/modules/agenda/constants';
import {
  ATENDIMENTO_FEATURES,
  MODULO_ATENDIMENTO,
  PAPEIS_CANAIS,
  ROTAS_ATENDIMENTO,
} from '@/modules/atendimento/constants';
import {
  PAPEIS_DO_INBOX,
  PAPEIS_QUE_GERENCIAM_ETIQUETAS,
} from '@/modules/atendimento/inbox/constants';
import { PAPEIS_QUE_GERENCIAM_RESPOSTAS } from '@/modules/atendimento/inbox/respostas-rapidas-constants';
import { SECOES_CONFIGURACOES_ATENDIMENTO } from '@/modules/atendimento/lib/secoes-configuracoes';
import { CRM_FEATURES, PAPEIS_GESTAO } from '@/modules/crm/constants';
import { SECOES_CONFIGURACOES } from '@/modules/crm/lib/secoes-configuracoes';
import { ROTAS_CRM } from '@/modules/crm/rotas';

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
 * @property {boolean} [configuracao] página de configuração do módulo: no menu lateral vira o
 *   "Configurar <módulo>" no fim do grupo, em vez de uma seção comum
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
    // S3-H01: a chave do módulo no back (`MODULO_KANBAN`), não o nome da entrada do menu.
    moduleKey: 'kanban_universal',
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
        // S2-012: o quadro e a lista de oportunidades; abre direto no quadro do funil principal.
        key: 'negocios',
        label: 'Negócios',
        path: ROTAS_CRM.NEGOCIOS,
        icon: BriefcaseBusiness,
        ativoEm: [ROTAS_CRM.NEGOCIOS],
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
        key: 'configuracoes',
        label: 'Configurações',
        // A página leva à primeira subseção visível.
        path: '/crm/configuracoes',
        icon: Settings2,
        configuracao: true,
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
        // Catálogo de etiquetas de conversa (S2-A07): só o DONO gerencia.
        key: 'etiquetas',
        label: 'Etiquetas',
        path: ROTAS_ATENDIMENTO.ETIQUETAS,
        icon: Tags,
        roles: PAPEIS_QUE_GERENCIAM_ETIQUETAS,
        feature: ATENDIMENTO_FEATURES.INBOX,
      },
      {
        // Respostas rápidas do "/" no inbox (S2-G03): só o DONO cadastra; a equipe usa.
        key: 'respostas-rapidas',
        label: 'Respostas rápidas',
        path: ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS,
        icon: Zap,
        roles: PAPEIS_QUE_GERENCIAM_RESPOSTAS,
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
        // Números do atendimento (S2-H01/H02): DONO/MASTER, com a flag do inbox, como o back.
        key: 'metricas',
        label: 'Números',
        path: ROTAS_ATENDIMENTO.METRICAS,
        icon: Activity,
        roles: PAPEIS_CANAIS,
        feature: ATENDIMENTO_FEATURES.INBOX,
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
        configuracao: true,
        roles: PAPEIS_CANAIS,
        // Cada seção tem a própria flag; Privacidade só pede o módulo.
        secoes: SECOES_CONFIGURACOES_ATENDIMENTO,
        ativoEm: [ROTAS_ATENDIMENTO.CONFIGURACOES],
      },
    ],
  },
  {
    // S2-B03: a agenda da equipe. Só com o módulo `agenda` contratado e a flag `agenda.base`.
    key: 'agenda',
    moduleKey: MODULO_AGENDA,
    label: 'Agenda',
    subtitle: 'Agendamentos',
    icon: CalendarDays,
    path: ROTAS_AGENDA.RAIZ,
    pages: [
      {
        key: 'agenda',
        label: 'Agenda',
        path: ROTAS_AGENDA.RAIZ,
        icon: CalendarDays,
        roles: PAPEIS_QUE_VEEM_A_AGENDA,
        feature: AGENDA_FEATURES.BASE,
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
