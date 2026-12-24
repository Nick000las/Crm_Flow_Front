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
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  LayoutGrid,
  MessagesSquare,
  Settings,
  Settings2,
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
import { PAPEIS_DO_INBOX } from '@/modules/atendimento/inbox/constants';
import { ABAS_DE_MENSAGENS, ABAS_DE_RESULTADOS } from '@/modules/atendimento/lib/abas-do-menu';
import {
  caminhoDaSecaoAtendimento,
  SECOES_CONFIGURACOES_ATENDIMENTO,
} from '@/modules/atendimento/lib/secoes-configuracoes';
import { CRM_FEATURES, PAPEIS_GESTAO } from '@/modules/crm/constants';
import { SECOES_CONFIGURACOES } from '@/modules/crm/lib/secoes-configuracoes';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import { MODULO_KANBAN } from '@/modules/kanban/constants';

import { moduloVisivel, paginaVisivel, podeVer } from './acesso';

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
 * @property {string} [termos] outras palavras que acham a página na busca (nomes antigos)
 * @property {readonly { pronta?: boolean, path?: string }[]} [secoes] subseções com papel/flag
 *   próprios; a página só aparece se alguma for visível (`paginaVisivel`). Com `path` na seção, são
 *   abas de rotas próprias: a página abre na primeira visível
 * @property {(key: string) => string} [caminhoDaSecao] endereço de cada seção sem `path`: com ele, as
 *   seções também aparecem na busca
 * @property {{ key: string, label: string, path: string, termos?: string }[]} [destinos] as seções
 *   visíveis com endereço, calculadas por `modulosVisiveis`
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
 * @property {string} [termos] outras palavras que acham o módulo na busca
 * @property {import('lucide-react').LucideIcon} icon
 * @property {string} path
 * @property {ModulePage[]} pages
 */

/** @type {ModuleEntry[]} */
const MODULES = [
  {
    key: 'dashboard',
    label: 'Início',
    termos: 'dashboard painel',
    subtitle: 'Visão executiva',
    icon: LayoutDashboard,
    path: '/dashboard',
    pages: [
      {
        key: 'overview',
        label: 'Início',
        termos: 'visão geral',
        path: '/dashboard',
        icon: Activity,
      },
    ],
  },
  {
    key: 'kanban',
    moduleKey: MODULO_KANBAN,
    label: 'Kanban',
    subtitle: 'Quadros e fluxos',
    icon: KanbanSquare,
    path: '/kanban',
    pages: [
      {
        key: 'workspace',
        label: 'Quadros',
        path: '/kanban',
        icon: LayoutGrid,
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
        label: 'Previsão de vendas',
        termos: 'forecast',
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
        label: 'Conversas',
        termos: 'inbox caixa de entrada',
        path: ROTAS_ATENDIMENTO.INBOX,
        icon: Inbox,
        roles: PAPEIS_DO_INBOX,
        feature: ATENDIMENTO_FEATURES.INBOX,
      },
      {
        // Números e Custos: papel e flag por aba, como o back.
        key: 'resultados',
        label: 'Resultados',
        path: ROTAS_ATENDIMENTO.METRICAS,
        icon: Activity,
        secoes: ABAS_DE_RESULTADOS,
        ativoEm: ABAS_DE_RESULTADOS.map((aba) => aba.path),
      },
      {
        // Respostas rápidas do "/" (só o DONO) e Mensagens aprovadas pela Meta (gestão).
        key: 'mensagens',
        label: 'Mensagens prontas',
        path: ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS,
        icon: Zap,
        secoes: ABAS_DE_MENSAGENS,
        ativoEm: ABAS_DE_MENSAGENS.map((aba) => aba.path),
      },
      {
        key: 'configuracoes-atendimento',
        label: 'Configurações',
        // A página leva à primeira seção; o segmento `:secao` fica na URL.
        path: ROTAS_ATENDIMENTO.CONFIGURACOES,
        icon: Settings2,
        configuracao: true,
        roles: PAPEIS_CANAIS,
        // Cada seção tem a própria flag; Limpeza de conversas só pede o módulo.
        secoes: SECOES_CONFIGURACOES_ATENDIMENTO,
        caminhoDaSecao: caminhoDaSecaoAtendimento,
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
        ativoEm: [ROTAS_AGENDA.CADASTRO, ROTAS_AGENDA.LISTA_DE_ESPERA],
        icon: CalendarDays,
        roles: PAPEIS_QUE_VEEM_A_AGENDA,
        feature: AGENDA_FEATURES.BASE,
      },
    ],
  },
];

/**
 * Itens fixos do rodapé da barra lateral. Configurações não é um módulo de trabalho:
 * não tem hierarquia de páginas e não compete com Início/CRM pela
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

/** A página com os destinos das seções visíveis; com abas, abre na primeira que a pessoa enxerga. */
function comDestinos(page, user) {
  const destinos = (page.secoes ?? [])
    .filter((secao) => secao.pronta !== false && podeVer(secao, user))
    .map((secao) => ({ ...secao, path: secao.path ?? page.caminhoDaSecao?.(secao.key) }))
    .filter((secao) => secao.path);

  if (destinos.length === 0) {
    return page;
  }

  return { ...page, destinos, path: page.caminhoDaSecao ? page.path : destinos[0].path };
}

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
    pages: entry.pages
      .filter((page) => paginaVisivel(page, user))
      .map((page) => comDestinos(page, user)),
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
