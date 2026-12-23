/**
 * @file API falsa com volume realista para abrir todas as telas principais do tenant. Serve os E2E
 * de acessibilidade e o medidor `tooling/medir-navegacao.js`: os dois veem as mesmas telas.
 */
import { etapa, semAutomacao } from './funil.js';

const INSTANTE = '2026-12-10T12:00:00.000Z';
const FUSO = 'America/Sao_Paulo';
const lista = (quantidade, criar) => Array.from({ length: quantidade }, (_, i) => criar(i + 1));

export const usuarioDasTelas = {
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['crm', 'kanban_universal', 'atendimento', 'agenda'],
  featuresAtivas: [
    'crm.forecast',
    'crm.formularios',
    'crm.layout',
    'crm.quadro_comercial',
    'crm.regras',
    'atendimento.inbox',
    'atendimento.canal_whatsapp',
    'atendimento.ia',
    'agenda.base',
    'kanban_universal.quadros_entidade',
  ],
};

const campo = (chave, label, tipo, ordem, extra = {}) => ({
  id: `f-${chave}`,
  chave,
  coluna: chave,
  label,
  labelPadrao: label,
  tipo,
  camada: 1,
  ativo: true,
  obrigatorio: chave === 'nome',
  ordem,
  acesso: 'edit',
  visibilidade: { create_form: true, detail: true, table: true, filter: true },
  capacidades: {
    canHide: true,
    canRename: true,
    canMakeOptional: true,
    canDelete: false,
    canBeSensitive: true,
  },
  ...extra,
});

export const CAMPOS = [
  campo('nome', 'Nome', 'texto', 1),
  campo('email', 'E-mail', 'email', 2),
  campo('telefone', 'Telefone', 'telefone', 3),
  campo('status', 'Etapa', 'selecao', 4),
  campo('ultimaInteracaoEm', 'Última interação', 'data', 5, { coluna: 'ultima_interacao_em' }),
  campo('valor', 'Valor', 'monetario', 6),
];

const FUNIL = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 60,
  automacao: semAutomacao,
  status: [
    etapa('a1', 'novo', 'Novo', 'aberto'),
    etapa('a2', 'contato', 'Contato', 'aberto'),
    etapa('a3', 'proposta', 'Proposta', 'aberto'),
    etapa('a4', 'ganho', 'Ganho', 'ganho'),
    etapa('a5', 'perdido', 'Perdido', 'perdido'),
  ],
};

const LEADS = lista(25, (n) => ({
  id: `l${n}`,
  nome: `Pessoa ${n} da Silva`,
  telefone: '11999990000',
  email: `pessoa${n}@example.test`,
  status: 'novo',
  valor: n * 100,
  usuario_responsavel_id: 'u1',
  ultima_interacao_em: INSTANTE,
  created_at: INSTANTE,
  updated_at: INSTANTE,
  ciclo_de_vida: 'oportunidade',
  oportunidades_abertas: 1,
}));

const NEGOCIO = {
  id: 'o1',
  leadId: 'l1',
  pipelineId: 'p1',
  origemId: null,
  titulo: 'Contrato anual',
  status: 'novo',
  categoria: 'aberto',
  valor: 1500,
  probabilidadeFechamento: null,
  probabilidadeEfetiva: 40,
  dataPrevistaFechamento: null,
  responsavelId: 'u1',
  arquivadaEm: null,
  criadaEm: INSTANTE,
  atualizadaEm: INSTANTE,
  pessoaNome: LEADS[0].nome,
  funilNome: 'Vendas',
  etapaNome: 'Novo',
};

const cardsDaColuna = (ref) =>
  lista(12, (n) => ({
    entidadeId: ref === 'novo' && n === 1 ? 'o1' : `${ref}-${n}`,
    leadId: `l${n}`,
    titulo: LEADS[n - 1].nome,
    tituloOportunidade: `Negócio ${n}`,
    atualizadoEm: INSTANTE,
    rotaFicha: `/crm/oportunidades/${ref === 'novo' && n === 1 ? 'o1' : `${ref}-${n}`}`,
    podeMover: true,
    subtitulo: [],
    destaques: [],
    selos: [],
  }));

const QUADRO = {
  id: 'b1',
  nome: 'Projeto Operação',
  boardType: 'trabalho',
  canEdit: true,
  participantes: [],
  colunas: ['Backlog', 'Em andamento', 'Concluído'].map((nome, ordem) => ({
    id: `c${ordem}`,
    nome,
    ordem,
    cards: lista(12, (n) => ({
      id: `card-${ordem}-${n}`,
      titulo: `Tarefa ${ordem + 1}.${n}`,
      dadosExtras: {},
      colunaId: `c${ordem}`,
      updatedAt: INSTANTE,
      responsavelId: 'u1',
    })),
  })),
};

const CONVERSAS = lista(15, (n) => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  status: 'aberta',
  modoIa: 'shadow',
  canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
  contato: { id: `contato-${n}`, nomePerfil: `Cliente ${n}`, telefone: '+5511999990000' },
  pessoa: null,
  responsavel: null,
  ultimaMensagem: {
    id: `m${n}`,
    direcao: 'entrada',
    tipo: 'texto',
    resumo: 'Olá, quero saber o preço.',
    statusEntrega: null,
    envioEstado: null,
    em: INSTANTE,
  },
  atividadeEm: INSTANTE,
  criadaEm: INSTANTE,
  janelaAbertaAte: '2030-01-01T00:00:00.000Z',
  transbordo: null,
  rascunhoPendenteId: null,
}));

const RECURSOS = ['Dra. Bia', 'Sala 1'].map((nome, i) => ({
  id: `rec${i + 1}`,
  tipo: i ? 'sala' : 'profissional',
  nome,
  unidadeId: null,
  ativo: true,
  expediente: [1, 2, 3, 4, 5].map((diaSemana) => ({ diaSemana, inicio: '08:00', fim: '18:00' })),
  bloqueios: [],
}));

const bloco = { quantidade: 2, soma: 900, ponderado: 300 };
const FORECAST = {
  fuso: FUSO,
  hoje: '2026-12-22',
  periodo: { de: '2026-09', ate: '2027-03' },
  filtros: { pipelineId: null, responsavelId: null, agrupar: 'total' },
  veValor: true,
  veProbabilidade: true,
  camposDesligados: [],
  vazio: false,
  meses: ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03'].map(
    (mes, i) => ({
      mes,
      realizado: { quantidade: 3, soma: i < 4 ? 5000 + i * 700 : 0 },
      ponderado: { quantidade: 4, soma: i < 3 ? 0 : 3000 + i * 200 },
      melhorCaso: { soma: 8000 },
      previsto: 9000,
      ganhasSemValor: 0,
    }),
  ),
  grupos: [],
  blocos: Object.fromEntries(
    ['atrasadas', 'antesDoPeriodo', 'semPrevisao', 'alemDoHorizonte', 'semValor'].map((chave) => [
      chave,
      bloco,
    ]),
  ),
};

const tempo = { amostra: 0, medianaSegundos: null, mediaSegundos: null };
const METRICAS = {
  periodo: { de: '2026-12-01', ate: '2026-12-22', fuso: FUSO, canalId: null },
  resumo: {
    conversas: 8,
    mensagensRecebidas: 20,
    resolvidas: 4,
    resolvidasPeloBot: 2,
    taxaDeResolucaoPeloBot: 0.5,
    comTransbordo: 1,
    taxaDeTransbordo: 0.1,
    leadsGerados: 2,
    oportunidadesGeradas: 2,
    oportunidadesGanhas: 1,
  },
  receitaInfluenciada: { valor: 1234.5, negocios: 3, semValor: 1, janelaDias: 30 },
  funil: [
    { etapa: 'iniciada', conversas: 8, taxa: 1 },
    { etapa: 'qualificada', conversas: 5, taxa: 0.625 },
    { etapa: 'agendada_ou_orcada', conversas: 3, taxa: 0.375 },
    { etapa: 'ganha', conversas: 1, taxa: 0.125 },
  ],
  tempos: { primeiraResposta: tempo, primeiraRespostaHumana: tempo, resolucao: tempo },
  motivosDoTransbordo: [],
  porDia: [],
  porHora: [],
  porCanal: [],
};

const USO_DE_IA = {
  mes: '2026-12',
  totalCentavos: 1234,
  tetoCentavos: 5000,
  percentual: 24.7,
  permitido: true,
  porModelo: [
    {
      modelo: 'claude-sonnet',
      chamadas: 120,
      tokensEntrada: 45000,
      tokensSaida: 9000,
      tokensCache: 3000,
      totalCentavos: 1234,
    },
  ],
};
const CUSTOS = {
  moeda: 'BRL',
  valoresPorMensagem: { marketing: 0.35, utility: 0.05, authentication: null },
  valorInformado: true,
  aviso: null,
  meses: ['2026-12', '2026-11'].map((mes) => ({
    mes,
    ia: { totalCentavos: 1234 },
    meta: {
      mensagens: { marketing: 10, utility: 20, authentication: 0, semCategoria: 0, total: 30 },
      custoCentavos: 450,
      completo: true,
    },
    totalCentavos: 1684,
    totalParcial: false,
  })),
};

const CONFIG = '/atendimento/configuracao';
const FIXAS = {
  '/auth/preferencias': {
    menu: { recolhido: false, gruposAbertos: ['crm', 'atendimento', 'kanban', 'agenda'] },
  },
  '/auth/settings': {
    email: usuarioDasTelas.email,
    mfaAtivo: false,
  },
  '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
  '/notificacoes/nao-lidas': { total: 0 },
  '/crm/usuarios': [{ id: 'u1', nome: 'Dora Dona' }],
  '/crm/leads/fields': CAMPOS,
  '/crm/configuracoes/campos': CAMPOS,
  '/crm/leads/search': { itens: LEADS, total: LEADS.length, pagina: 1, tamanho: 25 },
  '/crm/configuracoes/pipelines': [FUNIL],
  '/crm/configuracoes/pipelines/modelos': { modelos: [], limite: 5, usados: 1 },
  '/crm/catalogo': { itens: [], truncado: false },
  '/crm/forecast': FORECAST,
  '/crm/oportunidades': { itens: [NEGOCIO], total: 1, pagina: 1, tamanho: 25 },
  '/crm/leads/l1/oportunidades': [NEGOCIO],
  '/crm/oportunidades/o1/orcamentos': {
    itens: [],
    teto: { definido: true, percentualMaximo: 10, porProduto: [] },
    podeExcederTeto: true,
    hoje: '2026-12-22',
    limites: { itens: 50, quantidadeMaxima: 9999, observacoes: 500, validadeMaximaDias: 365 },
  },
  '/kanban/boards': [{ ...QUADRO, totalParticipantes: 2 }],
  '/kanban/boards/b1': QUADRO,
  '/atendimento/conversas': { itens: CONVERSAS, proximoCursor: null },
  '/atendimento/conversas/contagens': {
    minhas: 0,
    semDono: 15,
    comBot: 0,
    aguardandoHumano: 0,
    aguardandoAprovacao: 0,
    encerradas: 0,
  },
  '/atendimento/usuarios-para-transferencia': { itens: [] },
  '/atendimento/etiquetas': { itens: [], limite: 50 },
  '/atendimento/metricas': METRICAS,
  '/atendimento/uso-ia': USO_DE_IA,
  '/atendimento/custos': CUSTOS,
  [`${CONFIG}/bot`]: { ligado: false, canais: [] },
  [`${CONFIG}/instrucoes`]: { instrucoes: 'Somos um salão.', limite: 4000 },
  [`${CONFIG}/rotinas`]: { itens: [], limites: {} },
  '/agenda/recursos': { itens: RECURSOS, total: RECURSOS.length },
  '/agenda/servicos': { itens: [], total: 0 },
};

function quadroDaAgenda(params) {
  const inicio = new Date(`${params.get('data')}T03:00:00.000Z`);
  const dias = lista(Number(params.get('dias') ?? 1), (n) => {
    const de = new Date(inicio.getTime() + (n - 1) * 86_400_000);

    return {
      data: de.toISOString().slice(0, 10),
      diaSemana: de.getUTCDay(),
      inicio: de.toISOString(),
      fim: new Date(de.getTime() + 86_400_000).toISOString(),
    };
  });

  return { fuso: FUSO, dias, recursos: RECURSOS, reservas: [], truncado: false };
}

/** @param {string} path caminho sem o prefixo `/api` @param {URLSearchParams} params */
export function dadosDaTela(path, params, corpo) {
  if (path === '/auth/session') {
    return params.get('scope') === 'admin'
      ? { accessToken: null, user: null }
      : { accessToken: 'test-access-token', user: usuarioDasTelas };
  }

  if (path === '/me') {
    return usuarioDasTelas;
  }

  if (path in FIXAS) {
    return FIXAS[path];
  }

  if (path === '/agenda/quadro') {
    return quadroDaAgenda(params);
  }

  if (/^\/crm\/leads\/l\d+$/.test(path)) {
    return LEADS.find((lead) => path.endsWith(`/${lead.id}`));
  }

  if (path === '/agenda/oportunidades/o1/reservas') {
    return { fuso: FUSO, proximas: [], passadas: [] };
  }

  if (path === '/crm/oportunidades/o1') {
    return {
      oportunidade: NEGOCIO,
      pessoa: LEADS[0],
      proximaTarefa: null,
      historico: { vinculado: true, itens: [] },
    };
  }

  if (path.startsWith('/kanban/quadros/')) {
    if (path.endsWith('/colunas')) {
      return FUNIL.status.map(({ key, label, category }) => ({
        ref: key,
        nome: label,
        categoria: category,
        ativa: true,
      }));
    }

    if (path.endsWith('/cards/busca')) {
      return { proximoCursor: null, itens: cardsDaColuna(corpo?.colunaRef) };
    }

    if (path.endsWith('/resumo')) {
      return { total: 12, soma: 1200 };
    }
  }

  return [];
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ latenciaMs?: number }} [opcoes] espera fixa de cada resposta, para medir com rede real
 */
export async function simularApiDasTelas(page, { latenciaMs = 0 } = {}) {
  // Pelo início do caminho: no servidor de desenvolvimento, `src/**/api/*.js` também casaria com `/api/`.
  await page.route(
    ({ pathname }) => pathname.startsWith('/api/'),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const corpo = request.method() === 'GET' ? null : request.postDataJSON();
      const data = dadosDaTela(url.pathname.replace(/^\/api/, ''), url.searchParams, corpo);

      if (latenciaMs) {
        await new Promise((resolve) => setTimeout(resolve, latenciaMs));
      }

      await route.fulfill({ json: { statusCode: 200, data } });
    },
  );
}
