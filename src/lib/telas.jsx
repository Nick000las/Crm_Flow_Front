/**
 * @file Telas carregadas sob demanda: de que endereço cada uma é, o esqueleto que aparece no clique
 * e o que adiantar depois dela. É daqui que saem as rotas, a precarga e a resposta imediata do menu.
 */
import {
  BoardSkeleton,
  FormSkeleton,
  LinhasSkeleton,
  MetricsSkeleton,
  TableSkeleton,
} from '@/components/loading-skeletons';
import {
  AbasSkeleton,
  AgendaSkeleton,
  BarraSkeleton,
  CabecalhoSkeleton,
  ConfiguracoesSkeleton,
  ContaSkeleton,
  ConversasSkeleton,
  GaleriaSkeleton,
  LeadsSkeleton,
  ListaSkeleton,
  NegociosSkeleton,
  NumerosSkeleton,
  PrevisaoSkeleton,
} from '@/components/loading-skeletons-telas';
import { Skeleton } from '@/components/ui/skeleton';
import {
  MODELO_ARMAZENAMENTO,
  MODELO_EMPRESAS,
  MODELO_USO_DE_IA,
} from '@/modules/admin/lib/modelos-de-tabela';
import { ROTAS_AGENDA } from '@/modules/agenda/constants';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import { MODELO_TEMPLATES } from '@/modules/atendimento/lib/modelos-de-tabela';
import { consultaDosFunis } from '@/modules/crm/hooks/use-pipelines';
import { MODELO_FORMULARIOS } from '@/modules/crm/lib/modelos-de-tabela';
import LeadsPage from '@/modules/crm/pages/leads-page';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import { EsqueletoDoInicio } from '@/modules/dashboard/components/esqueleto-do-inicio';
import BoardsGalleryPage from '@/modules/kanban/pages/boards-gallery-page';

import { criarCarregador } from './carregador';
import { chaveDaTela, temQuadro } from './chave-da-tela';

/**
 * @typedef {Object} Tela
 * @property {string} chave
 * @property {(endereco: { pathname: string, search: string }) => boolean} ehDaqui
 * @property {import('react').ReactNode} [esqueleto] sem ele, nada aparece enquanto carrega
 * @property {ReturnType<typeof criarCarregador>} [carregador] sem ele, a tela já está no app
 * @property {string} [exporta] nome exportado pelo módulo; omitido = `default`
 * @property {boolean} [porCima] abre sobre outra tela, que continua montada
 * @property {(authApi: object) => { queryKey: unknown[], queryFn: Function }} [consulta] a primeira
 *   leitura da tela, buscada junto com o código para não esperar na fila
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

/** @type {Record<string, Omit<Tela, 'chave'>>} */
const DEFINICOES = {
  inicio: {
    ehDaqui: exato('/dashboard'),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={2} className="mx-auto mb-5 w-full max-w-painel" sobretitulo />
        <EsqueletoDoInicio />
      </>
    ),
  },
  galeria: {
    ehDaqui: ({ pathname, search }) => pathname === '/kanban' && !temQuadro(search),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={1} />
        <BarraSkeleton className="mb-9" filtros={1} />
        <GaleriaSkeleton />
      </>
    ),
    carregador: jaNoApp(BoardsGalleryPage),
    depois: ['quadro'],
  },
  quadro: {
    ehDaqui: ({ pathname, search }) => pathname === '/kanban' && temQuadro(search),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={2} sobretitulo />
        <BarraSkeleton className="mb-4" linhasNoCelular={4} />
        <BoardSkeleton label="Carregando quadro…" />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/kanban/pages/kanban-page')),
  },
  leads: {
    ehDaqui: ({ pathname }) => pathname === ROTAS_CRM.LISTA || pathname.startsWith('/crm/leads/'),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={1} sobretitulo />
        <AbasSkeleton abas={3} />
        <BarraSkeleton className="mb-4" />
        <LeadsSkeleton label="Carregando leads…" />
      </>
    ),
    carregador: jaNoApp(LeadsPage),
    depois: ['ficha'],
  },
  negocios: {
    ehDaqui: dentroDe(ROTAS_CRM.NEGOCIOS),
    esqueleto: <NegociosSkeleton />,
    carregador: criarCarregador(() => import('@/modules/crm/pages/negocios-page')),
    consulta: consultaDosFunis,
    depois: ['painel', 'ficha'],
  },
  previsao: {
    ehDaqui: dentroDe(ROTAS_CRM.FORECAST),
    esqueleto: (
      <>
        <CabecalhoSkeleton descricao sobretitulo />
        <AbasSkeleton />
        <BarraSkeleton className="mb-4" />
        <PrevisaoSkeleton />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/crm/pages/forecast-page')),
  },
  formularios: {
    ehDaqui: dentroDe(ROTAS_CRM.FORMULARIOS),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={1} descricao sobretitulo />
        <TableSkeleton label="Carregando formulários…" modelo={MODELO_FORMULARIOS} rows={3} />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/crm/pages/formularios-page')),
  },
  importar: {
    ehDaqui: dentroDe(ROTAS_CRM.IMPORTAR),
    esqueleto: (
      <div className="mx-auto w-full max-w-formulario">
        <CabecalhoSkeleton descricao sobretitulo />
        <Skeleton className="mb-6 h-6" />
        <div aria-busy="true" role="status">
          <span className="sr-only">Carregando a importação…</span>
          <Skeleton className="h-112 rounded-xl" />
        </div>
      </div>
    ),
    carregador: criarCarregador(() => import('@/modules/crm/pages/importar-page')),
  },
  configuracoesDoCrm: {
    ehDaqui: dentroDe(ROTAS_CRM.CONFIGURACOES),
    esqueleto: (
      <>
        <CabecalhoSkeleton sobretitulo />
        <ConfiguracoesSkeleton abas={5} />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/crm/pages/configuracoes-page')),
  },
  agenda: {
    ehDaqui: exato(ROTAS_AGENDA.RAIZ),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={2} descricao />
        <BarraSkeleton className="mb-12" />
        <AgendaSkeleton />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/agenda/pages/agenda-page')),
  },
  cadastroDaAgenda: {
    ehDaqui: dentroDe(ROTAS_AGENDA.CADASTRO),
    esqueleto: (
      <>
        <CabecalhoSkeleton descricao sobretitulo />
        <AbasSkeleton abas={6} />
        <ListaSkeleton label="Carregando o cadastro da agenda…" />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/agenda/pages/agenda-cadastro-page')),
  },
  listaDeEspera: {
    ehDaqui: dentroDe(ROTAS_AGENDA.LISTA_DE_ESPERA),
    esqueleto: (
      <>
        <CabecalhoSkeleton descricao sobretitulo />
        <Skeleton className="mb-4 h-10 w-44" />
        <ListaSkeleton label="Carregando a lista de espera…" />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/agenda/pages/lista-de-espera-page')),
  },
  conversas: {
    ehDaqui: dentroDe(ROTAS_ATENDIMENTO.INBOX),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={1} sobretitulo />
        <ConversasSkeleton />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/inbox-page')),
  },
  respostasRapidas: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS),
    esqueleto: (
      <>
        <CabecalhoSkeleton descricao sobretitulo />
        <AbasSkeleton />
        <LinhasSkeleton
          controles={['h-5 w-20', 'h-8 w-32']}
          label="Carregando respostas…"
          linha="min-h-14.5"
          separadas
        />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/respostas-rapidas-page')),
    depois: ['templates'],
  },
  templates: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.TEMPLATES),
    esqueleto: (
      <>
        <CabecalhoSkeleton descricao sobretitulo />
        <AbasSkeleton />
        <TableSkeleton label="Carregando mensagens…" modelo={MODELO_TEMPLATES} />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/templates-page')),
    depois: ['respostasRapidas'],
  },
  metricas: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.METRICAS),
    esqueleto: (
      <>
        <CabecalhoSkeleton descricao sobretitulo />
        <AbasSkeleton />
        <BarraSkeleton className="mb-4" />
        <NumerosSkeleton />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/metricas-page')),
    depois: ['usoDeIa'],
  },
  usoDeIa: {
    ehDaqui: exato(ROTAS_ATENDIMENTO.USO_IA),
    esqueleto: (
      <>
        <CabecalhoSkeleton descricao sobretitulo />
        <AbasSkeleton />
        <MetricsSkeleton label="Carregando os custos…" rows={3} stats={2} />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/uso-ia-page')),
    depois: ['metricas'],
  },
  fluxoDaRotina: {
    ehDaqui: ({ pathname }) =>
      /^\/atendimento\/configuracoes\/rotinas\/[^/]+\/fluxo$/.test(pathname),
    esqueleto: (
      <>
        <CabecalhoSkeleton sobretitulo />
        <FormSkeleton fields={3} label="Carregando o fluxo…" />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/atendimento/pages/fluxo-da-rotina-page')),
  },
  configuracoesDoAtendimento: {
    ehDaqui: dentroDe(ROTAS_ATENDIMENTO.CONFIGURACOES),
    esqueleto: (
      <>
        <CabecalhoSkeleton sobretitulo />
        <ConfiguracoesSkeleton />
      </>
    ),
    carregador: criarCarregador(
      () => import('@/modules/atendimento/pages/configuracoes-atendimento-page'),
    ),
  },
  conta: {
    ehDaqui: exato('/configuracoes'),
    esqueleto: (
      <>
        <CabecalhoSkeleton />
        <ContaSkeleton />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/configuracoes/pages/configuracoes-page')),
  },
  empresas: {
    ehDaqui: exato('/admin/tenants'),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={1} />
        <TableSkeleton label="Carregando empresas…" modelo={MODELO_EMPRESAS} />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/admin/pages/tenants-page')),
    depois: ['empresa'],
  },
  empresa: {
    ehDaqui: dentroDe('/admin/tenants'),
    esqueleto: (
      <>
        <CabecalhoSkeleton sobretitulo />
        <FormSkeleton label="Carregando a empresa…" />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/admin/pages/tenant-detail-page')),
  },
  armazenamento: {
    ehDaqui: exato('/admin/armazenamento'),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={1} descricao />
        <MetricsSkeleton
          label="Carregando o armazenamento…"
          modelo={MODELO_ARMAZENAMENTO}
          stats={1}
        />
      </>
    ),
    carregador: criarCarregador(() => import('@/modules/admin/pages/armazenamento-page')),
  },
  usoDeIaDoAdmin: {
    ehDaqui: exato('/admin/uso-ia'),
    esqueleto: (
      <>
        <CabecalhoSkeleton acoes={1} descricao />
        <TableSkeleton label="Carregando o uso de IA…" modelo={MODELO_USO_DE_IA} rows={5} />
      </>
    ),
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

/**
 * A tela que o clique abre no lugar da atual, ou `null` se ela continua. Aba vizinha conta como a
 * mesma tela: o esqueleto inteiro faria o título e as abas piscarem.
 */
export function trocaDeTela(atual, destino) {
  const proxima = telaDoEndereco(destino);
  const continua = proxima === telaDoEndereco(atual) || chaveDaTela(destino) === chaveDaTela(atual);

  return continua ? null : proxima;
}

/** Adianta o código. Falha em silêncio: o clique tenta de novo e cuida do erro. */
export async function precarregar(tela) {
  await tela.carregador?.carregar().catch(() => {});
}

/** Adianta tudo o que um endereço do app abre: a tela e o que fica por cima dela. */
export function precarregarEndereco(endereco) {
  LISTA.filter((tela) => tela.ehDaqui(endereco)).forEach(precarregar);
}
