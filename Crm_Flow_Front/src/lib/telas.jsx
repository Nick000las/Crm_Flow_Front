/**
 * @file Telas carregadas sob demanda: de que endereço cada uma é, o esqueleto que aparece no clique
 * e o que adiantar depois dela. É daqui que saem as rotas, a precarga e a resposta imediata do menu.
 */
import {
  BoardSkeleton,
  CardGridSkeleton,
  FormSkeleton,
  MetricsSkeleton,
  TableSkeleton,
} from '@/components/loading-skeletons';
import { ROTAS_AGENDA } from '@/modules/agenda/constants';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import LeadsPage from '@/modules/crm/pages/leads-page';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import BoardsGalleryPage from '@/modules/kanban/pages/boards-gallery-page';

import { criarCarregador } from './carregador';

/**
 * @typedef {Object} Tela
 * @property {string} chave
 * @property {(endereco: { pathname: string, search: string }) => boolean} ehDaqui
 * @property {import('react').ReactNode} [esqueleto] sem ele, nada aparece enquanto carrega
 * @property {ReturnType<typeof criarCarregador>} [carregador] sem ele, a tela já está no app
 * @property {string} [exporta] nome exportado pelo módulo; omitido = `default`
 * @property {boolean} [porCima] abre sobre outra tela, que continua montada
 * @property {string[]} [depois] telas que costumam vir em seguida: carregam quando esta aparece
 */

/**
 * Telas leves e muito usadas vão no arquivo de abertura: separadas, o clique logo na abertura
 * esperava mais do que antes.
 */
const jaNoApp = (Pagina) => {
  const modulo = { default: Pagina };

  return { modulo, carregar: async () => modulo };
};

const exato =
  (...caminhos) =>
  ({ pathname }) =>
    caminhos.includes(pathname);
const dentroDe =
  (raiz) =>
  ({ pathname }) =>
    pathname === raiz || pathname.startsWith(`${raiz}/`);
const temQuadro = (search) => Boolean(new URLSearchParams(search).get('quadro'));

/** @type {Record<string, Omit<Tela, 'chave'>>} */
const DEFINICOES = {
  inicio: {
    ehDaqui: exato('/dashboard'),
    esqueleto: <CardGridSkeleton cards={3} label="Carregando o início…" />,
  },
  galeria: {
    ehDaqui: ({ pathname, search }) => pathname === '/kanban' && !temQuadro(search),
    esqueleto: <CardGridSkeleton label="Carregando quadros…" />,
    carregador: jaNoApp(BoardsGalleryPage),
    depois: ['quadro'],
  },
  quadro: {
    ehDaqui: ({ pathname, search }) => pathname === '/kanban' && temQuadro(search),
    esqueleto: <BoardSkeleton label="Carregando quadro…" />,
    carregador: criarCarregador(() => import('@/modules/kanban/pages/kanban-page')),
  },
  leads: {
    ehDaqui: ({ pathname }) => pathname === ROTAS_CRM.LISTA || pathname.startsWith('/crm/leads/'),
    esqueleto: <TableSkeleton label="Carregando leads…" />,
    carregador: jaNoApp(LeadsPage),
    depois: ['ficha'],
  },
  negocios: {
    ehDaqui: dentroDe(ROTAS_CRM.NEGOCIOS),
    esqueleto: <BoardSkeleton label="Carregando negócios…" />,
    carregador: criarCarregador(() => import('@/modules/crm/pages/negocios-page')),
    depois: ['painel', 'ficha'],
  },
  previsao: {
    ehDaqui: dentroDe(ROTAS_CRM.FORECAST),
    esqueleto: <MetricsSkeleton label="Carregando a previsão…" />,
    carregador: criarCarregador(() => import('@/modules/crm/pages/forecast-page')),
  },
  formularios: {
    ehDaqui: dentroDe(ROTAS_CRM.FORMULARIOS),
    esqueleto: <TableSkeleton columns={3} label="Carregando formulários…" rows={3} />,
    carregador: criarCarregador(() => import('@/modules/crm/pages/formularios-page')),
  },
  importar: {
    ehDaqui: dentroDe(ROTAS_CRM.IMPORTAR),
    esqueleto: <FormSkeleton fields={2} label="Carregando a importação…" />,
    carregador: criarCarregador(() => import('@/modules/crm/pages/importar-page')),
  },
  configuracoesDoCrm: {
    ehDaqui: dentroDe(ROTAS_CRM.CONFIGURACOES),
    esqueleto: <FormSkeleton label="Carregando configurações…" />,
    carregador: criarCarregador(() => import('@/modules/crm/pages/configuracoes-page')),
  },
  agenda: {
    ehDaqui: exato(ROTAS_AGENDA.RAIZ),
    esqueleto: <BoardSkeleton label="Carregando a agenda…" />,
    carregador: criarCarregador(() => import('@/modules/agenda/pages/agenda-page')),
  },
  cadastroDaAgenda: {
    ehDaqui: dentroDe(ROTAS_AGENDA.CADASTRO),
    esqueleto: <FormSkeleton label="Carregando o cadastro da agenda…" />,
    carregador: criarCarregador(() => import('@/modules/agenda/pages/agenda-cadastro-page')),
  },
  listaDeEspera: {
    ehDaqui: dentroDe(ROTAS_AGENDA.LISTA_DE_ESPERA),
    esqueleto: <TableSkeleton columns={2} label="Carregando a lista de espera…" rows={4} />,
    carregador: criarCarregador(() => import('@/modules/agenda/pages/lista-de-espera-page')),
  },
  conversas: {
    ehDaqui: dentroDe(ROTAS_ATENDIMENTO.INBOX),
    esqueleto: <TableSkeleton columns={3} label="Carregando conversas…" rows={3} />,
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/inbox-page')),
  },
  respostasRapidas: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS),
    esqueleto: <TableSkeleton columns={3} label="Carregando respostas…" rows={3} />,
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/respostas-rapidas-page')),
  },
  templates: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.TEMPLATES),
    esqueleto: <TableSkeleton columns={3} label="Carregando mensagens…" rows={3} />,
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/templates-page')),
  },
  metricas: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.METRICAS),
    esqueleto: <MetricsSkeleton label="Carregando os números…" rows={3} />,
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/metricas-page')),
  },
  usoDeIa: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.USO_IA),
    esqueleto: <MetricsSkeleton label="Carregando os custos…" rows={3} />,
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/uso-ia-page')),
  },
  fluxoDaRotina: {
    ehDaqui: ({ pathname }) =>
      /^\/atendimento\/configuracoes\/rotinas\/[^/]+\/fluxo$/.test(pathname),
    esqueleto: <FormSkeleton fields={3} label="Carregando o fluxo…" />,
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/fluxo-da-rotina-page')),
  },
  configuracoesDoAtendimento: {
    ehDaqui: dentroDe(ROTAS_ATENDIMENTO.CONFIGURACOES),
    esqueleto: <FormSkeleton fields={3} label="Carregando configurações…" />,
    carregador: criarCarregador(
      () => import('@/modules/atendimento/pages/configuracoes-atendimento-page'),
    ),
  },
  conta: {
    ehDaqui: exato('/configuracoes'),
    esqueleto: <FormSkeleton label="Carregando a conta…" />,
    carregador: criarCarregador(() => import('@/modules/configuracoes/pages/configuracoes-page')),
  },
  empresas: {
    ehDaqui: exato('/admin/tenants'),
    esqueleto: <TableSkeleton label="Carregando empresas…" />,
    carregador: criarCarregador(() => import('@/modules/admin/pages/tenants-page')),
    depois: ['empresa'],
  },
  empresa: {
    ehDaqui: dentroDe('/admin/tenants'),
    esqueleto: <FormSkeleton label="Carregando a empresa…" />,
    carregador: criarCarregador(() => import('@/modules/admin/pages/tenant-detail-page')),
  },
  armazenamento: {
    ehDaqui: exato('/admin/armazenamento'),
    esqueleto: <MetricsSkeleton label="Carregando o armazenamento…" />,
    carregador: criarCarregador(() => import('@/modules/admin/pages/armazenamento-page')),
  },
  usoDeIaDoAdmin: {
    ehDaqui: exato('/admin/uso-ia'),
    esqueleto: <MetricsSkeleton label="Carregando o uso de IA…" />,
    carregador: criarCarregador(() => import('@/modules/admin/pages/uso-ia-page')),
  },
  ficha: {
    porCima: true,
    ehDaqui: ({ pathname }) => /^\/(?:crm|atendimento)\/(?:.+\/)?leads\/[^/]+$/.test(pathname),
    carregador: criarCarregador(() => import('@/modules/crm/components/lead-sheet')),
    exporta: 'LeadSheet',
  },
  painel: {
    porCima: true,
    ehDaqui: ({ pathname }) => /^\/crm\/(?:negocios\/)?oportunidades\/[^/]+$/.test(pathname),
    carregador: criarCarregador(() => import('@/modules/crm/components/negocio/painel-negocio')),
    exporta: 'PainelNegocio',
  },
};

/** @type {Record<string, Tela>} */
export const TELAS = Object.fromEntries(
  Object.entries(DEFINICOES).map(([chave, tela]) => [chave, { chave, ...tela }]),
);

const LISTA = Object.values(TELAS);

/** A tela de um endereço, ou `null` (redirecionamento ou rota desconhecida). */
export const telaDoEndereco = (endereco) =>
  LISTA.find((tela) => !tela.porCima && tela.ehDaqui(endereco)) ?? null;

/** Adianta o código. Falha em silêncio: o clique tenta de novo e cuida do erro. */
export async function precarregar(tela) {
  await tela.carregador?.carregar().catch(() => {});
}

/** Adianta tudo o que um endereço do app abre: a tela e o que fica por cima dela. */
export function precarregarEndereco(endereco) {
  LISTA.filter((tela) => tela.ehDaqui(endereco)).forEach(precarregar);
}
