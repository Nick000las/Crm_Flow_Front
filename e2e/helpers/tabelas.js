/**
 * @file API falsa das telas com tabela (textos curtos e longos de propósito) e a medida das colunas:
 * segura as respostas para comparar o esqueleto com a tela pronta.
 */
import { dadosDaTela, usuarioDasTelas } from './api-das-telas.js';

const INSTANTE = '2026-12-10T12:00:00.000Z';
const LONGO = 'Comércio de Materiais de Construção e Acabamentos Irmãos Albuquerque Ltda';
const lista = (quantidade, criar) => Array.from({ length: quantidade }, (_, i) => criar(i + 1));
const nomeDe = (n, base) => (n % 3 === 1 ? `${LONGO} ${n}` : `${base} ${n}`);

const DONO = {
  ...usuarioDasTelas,
  featuresAtivas: [
    ...usuarioDasTelas.featuresAtivas.filter((feature) => feature !== 'crm.layout'),
    'crm.arquivo',
    'crm.massa',
    'crm.listas',
    'crm.score',
    'crm.permissoes',
    'crm.catalogo',
  ],
};
const MASTER = { id: 'm1', nome: 'Master', email: 'master@example.test', role: 'MASTER' };

const LEADS = lista(25, (n) => ({
  id: `l${n}`,
  nome: nomeDe(n, 'Ana'),
  telefone: '11999990000',
  email: n % 2 ? `contato.comercial.numero.${n}@empresa-de-nome-comprido.example.test` : null,
  status: 'novo',
  valor: n * 12_345,
  usuario_responsavel_id: 'u1',
  ultima_interacao_em: INSTANTE,
  created_at: INSTANTE,
  updated_at: INSTANTE,
  esfriando_desde: n === 2 ? INSTANTE : null,
  oportunidades_abertas: 1,
}));

const NEGOCIOS = lista(25, (n) => ({
  id: `o${n}`,
  leadId: `l${n}`,
  pipelineId: 'p1',
  titulo: n % 2 ? nomeDe(n, 'Contrato') : null,
  status: 'novo',
  categoria: 'aberto',
  valor: n * 1500,
  probabilidadeEfetiva: 40,
  responsavelId: 'u1',
  criadaEm: INSTANTE,
  atualizadaEm: INSTANTE,
  ultimaInteracaoEm: n % 2 ? INSTANTE : null,
  pessoaNome: nomeDe(n, 'Pessoa'),
  funilNome: 'Vendas',
  etapaNome: n % 2 ? 'Novo' : 'Aguardando retorno do cliente',
}));

const EMPRESAS = lista(6, (n) => ({
  id: `t${n}`,
  nome: nomeDe(n, 'Acme'),
  subdomain: n % 2 ? 'comercio-de-materiais-de-construcao' : 'acme',
  status: n % 2 ? 'active' : 'suspended',
  modulosContratados: n % 2 ? ['crm', 'kanban_universal', 'atendimento', 'agenda'] : ['crm'],
  features: [],
}));

const CANAIS = lista(3, (n) => ({
  id: `canal-${n}`,
  tipo: 'whatsapp',
  nome: nomeDe(n, 'Loja'),
  numeroExibicao: '+55 11 99999-0000',
  phoneNumberId: `20000000000000${n}`,
  wabaId: null,
  filaId: null,
  estado: n === 2 ? 'inativo' : 'ativo',
  tokenConfigurado: true,
  criadoEm: INSTANTE,
  atualizadoEm: INSTANTE,
}));

const TEMPLATES = lista(5, (n) => ({
  id: `tp${n}`,
  canalId: 'canal-1',
  nome: n === 1 ? 'confirmacao_de_agendamento_com_endereco_e_orientacoes' : `aviso_${n}`,
  idioma: 'pt_BR',
  categoria: 'utility',
  cabecalho: null,
  corpo: 'Olá!',
  rodape: null,
  variaveis: [],
  botoes: [],
  estado: n % 2 ? 'aprovado' : 'em_aprovacao',
  motivoRejeicao: null,
  metaTemplateId: null,
  atualizadoEm: INSTANTE,
}));

const OPCOES = lista(6, (n) => ({
  id: `op${n}`,
  key: `op_${n}`,
  label: n === 1 ? 'Indicação de um cliente antigo da empresa' : `Origem ${n}`,
  color: '#2563EB',
  position: n,
  category: null,
  ativo: true,
  usos: n * 1111,
}));

const FAIXAS = [
  { chave: 'frio', rotulo: 'Frio', minimo: null, maximo: 30, cor: '#2563EB' },
  { chave: 'quente', rotulo: 'Quente', minimo: 31, maximo: null, cor: '#DC2626' },
];

const RESPOSTAS = {
  '/crm/leads/search': { itens: LEADS, total: 60, pagina: 1, tamanho: 25 },
  '/crm/oportunidades': { itens: NEGOCIOS, total: 60, pagina: 1, tamanho: 25 },
  '/crm/configuracoes/listas': Object.fromEntries(
    ['fonte_lead', 'motivo_perda', 'tipo_atividade', 'tag', 'status'].map((tipo) => [tipo, OPCOES]),
  ),
  '/crm/configuracoes/permissoes': {
    papeis: ['OPERADOR'],
    campos: lista(6, (n) => ({
      id: `f${n}`,
      chave: `campo${n}`,
      label: nomeDe(n, 'Campo'),
      camada: 1,
      podeRestringir: n > 1,
      acessos: { OPERADOR: 'edit' },
    })),
  },
  '/crm/configuracoes/score': {
    regras: [],
    faixas: FAIXAS,
    faixasConfiguradas: true,
    recalculo: null,
  },
  '/crm/configuracoes/formularios': lista(3, (n) => ({
    id: `form${n}`,
    nome: nomeDe(n, 'Anamnese'),
    descricao: n === 2 ? `Perguntas antes da primeira visita. ${LONGO}` : null,
    ativo: true,
    validadeDias: 7 * n,
    versaoAtual: 1,
    atualizadoEm: INSTANTE,
  })),
  '/crm/catalogo': {
    truncado: false,
    itens: lista(4, (n) => ({
      id: `i${n}`,
      nome: nomeDe(n, 'Item'),
      descricao: n === 2 ? `Inclui ${LONGO}` : null,
      preco: n % 2 ? { centavos: 1_234_567 * n, aPartirDe: true } : null,
      ativo: true,
      criadoEm: INSTANTE,
      atualizadoEm: INSTANTE,
    })),
  },
  '/crm/forecast/oportunidades': {
    itens: NEGOCIOS.slice(0, 10).map((negocio) => ({
      id: negocio.id,
      leadId: negocio.leadId,
      pessoa: negocio.pessoaNome,
      statusLabel: negocio.etapaNome,
      valor: negocio.valor,
      probabilidadeEfetiva: 40,
      ponderado: negocio.valor * 0.4,
      dataPrevistaFechamento: '2026-12-28',
      responsavelId: 'u1',
    })),
    total: 40,
    pagina: 1,
    tamanho: 25,
  },
  '/atendimento/canais': CANAIS,
  '/atendimento/canais/qualidade': [],
  '/atendimento/filas': { itens: [{ id: 'fila-1', nome: 'Suporte', membros: [] }] },
  '/atendimento/configuracao/bot': {
    ligado: true,
    canais: CANAIS.map(({ id }) => ({ id, ligado: true })),
  },
  '/atendimento/templates': TEMPLATES,
  '/admin/tenants': EMPRESAS,
  '/admin/armazenamento': {
    usadoBytes: 5e9,
    cotaBytes: 1e10,
    percentual: 50,
    porTenant: EMPRESAS.map(({ id, nome }, i) => ({
      tenantId: id,
      nome,
      bytes: 10 ** (9 - i),
      arquivos: 1234 * (i + 1),
    })),
  },
  '/admin/atendimento/uso-ia': EMPRESAS.map(({ id, nome }, i) => ({
    tenantId: id,
    nome,
    totalCentavos: 123_456 * i,
    tetoCentavos: i % 2 ? 500_000 : null,
    percentual: i % 2 ? 24.7 : null,
    permitido: Boolean(i % 2),
    motivo: i % 2 ? undefined : 'teto_nao_definido',
  })),
};

/** As telas com tabela. `nome` é o do teste; `dados`, a leitura que preenche a tabela. */
export const TELAS_COM_TABELA = [
  { nome: 'leads', url: '/crm', dados: '/crm/leads/search' },
  { nome: 'negócios em lista', url: '/crm/negocios?visao=lista', dados: '/crm/oportunidades' },
  { nome: 'formulários', url: '/crm/formularios', dados: '/crm/configuracoes/formularios' },
  { nome: 'campos', url: '/crm/configuracoes/campos', dados: '/crm/configuracoes/campos' },
  { nome: 'listas', url: '/crm/configuracoes/listas', dados: '/crm/configuracoes/listas' },
  {
    nome: 'permissões',
    url: '/crm/configuracoes/permissoes',
    dados: '/crm/configuracoes/permissoes',
  },
  {
    nome: 'faixas do perfil',
    url: '/crm/configuracoes/pontuacao',
    dados: '/crm/configuracoes/score',
  },
  {
    nome: 'catálogo',
    url: '/crm/configuracoes/catalogo',
    dados: '/crm/catalogo',
    // Com a IA do atendimento, o catálogo é o de lá.
    semFeature: 'atendimento.ia',
  },
  {
    nome: 'lista da previsão',
    url: '/crm/forecast?mes=2026-12&tipo=aberto',
    dados: '/crm/forecast/oportunidades',
  },
  { nome: 'canais', url: '/atendimento/canais', dados: '/atendimento/canais' },
  { nome: 'mensagens prontas', url: '/atendimento/templates', dados: '/atendimento/templates' },
  { nome: 'custos', url: '/atendimento/uso-ia', dados: '/atendimento/custos' },
  { nome: 'empresas', url: '/admin/tenants', dados: '/admin/tenants', master: true },
  {
    nome: 'armazenamento',
    url: '/admin/armazenamento',
    dados: '/admin/armazenamento',
    master: true,
  },
  {
    nome: 'uso de IA por empresa',
    url: '/admin/uso-ia',
    dados: '/admin/atendimento/uso-ia',
    master: true,
  },
];

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ master?: boolean, semFeature?: string, respostas?: Record<string, unknown>, segurar?: (path: string) => boolean }} [opcoes]
 * @returns {Promise<{ liberar: () => void, segurarDeNovo: () => void }>} `segurar` diz que respostas
 *   esperam o `liberar()`
 */
export async function simularTabelas(
  page,
  { master = false, semFeature, respostas = {}, segurar } = {},
) {
  let soltar = () => {};
  let espera = Promise.resolve();
  const segurarDeNovo = () => {
    espera = new Promise((resolve) => {
      soltar = resolve;
    });
  };

  if (segurar) {
    segurarDeNovo();
  }

  await page.route(
    ({ pathname }) => pathname.startsWith('/api/'),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace(/^\/api/, '');
      const corpo = request.method() === 'GET' ? null : request.postDataJSON();
      const usuario = master
        ? MASTER
        : { ...DONO, featuresAtivas: DONO.featuresAtivas.filter((item) => item !== semFeature) };
      let data;

      if (path === '/auth/session') {
        const daArea = (url.searchParams.get('scope') === 'admin') === master;

        data = daArea
          ? { accessToken: 'test-access-token', user: usuario }
          : { accessToken: null, user: null };
      } else if (path === '/me') {
        data = usuario;
      } else {
        data = respostas[path] ?? RESPOSTAS[path] ?? dadosDaTela(path, url.searchParams, corpo);

        if (segurar?.(path)) {
          await espera;
        }
      }

      await route.fulfill({ json: { statusCode: 200, data } }).catch(() => {});
    },
  );

  return { liberar: () => soltar(), segurarDeNovo };
}

/**
 * Posição e largura das colunas da primeira tabela visível do conteúdo, com a altura do cabeçalho e
 * das linhas.
 *
 * @param {import('@playwright/test').Page} page
 */
export function medirColunas(page) {
  return page.evaluate(() => {
    const visivel = (no) => no.checkVisibility() && no.getBoundingClientRect().width > 1;
    const caixa = (no) => {
      const { left, width } = no.getBoundingClientRect();

      return { x: Math.round(left * 10) / 10, largura: Math.round(width * 10) / 10 };
    };
    const tabela = [...document.querySelectorAll('#conteudo-principal table')].find(visivel);

    const espera = [
      ...document.querySelectorAll('#conteudo-principal [data-slot="cartoes-em-espera"]'),
    ].find(visivel);

    if (espera) {
      return {
        carregando: true,
        colunas: [],
        topo: Math.round(espera.getBoundingClientRect().top),
        alturas: [
          ...new Set(
            [...espera.children].map((no) => Math.round(no.getBoundingClientRect().height)),
          ),
        ],
        celulas: [],
      };
    }

    if (!tabela) {
      return null;
    }

    const titulos = [...tabela.querySelectorAll('thead th')].filter(visivel);
    const linhas = [...tabela.querySelectorAll('tbody tr')].filter(visivel);

    return {
      carregando: Boolean(tabela.closest('[aria-busy="true"]')),
      colunas: titulos.map(caixa),
      topo: Math.round(tabela.getBoundingClientRect().top),
      alturas: [...new Set(linhas.map((tr) => Math.round(tr.getBoundingClientRect().height)))],
      celulas: [...(linhas[0]?.children ?? [])].filter(visivel).map(caixa),
    };
  });
}
