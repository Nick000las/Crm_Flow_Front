/**
 * @file API falsa das configurações e das atividades do CRM, com estado: o que a tela salva volta na
 * leitura seguinte. O resto das telas vem de `api-das-telas.js`.
 */
import { CAMPOS, dadosDaTela, usuarioDasTelas } from './api-das-telas.js';

const INSTANTE = '2026-12-10T12:00:00.000Z';

const usuario = {
  ...usuarioDasTelas,
  featuresAtivas: [
    'crm.atividades',
    'crm.distribuicao',
    'crm.formularios',
    'crm.quadro_comercial',
    'crm.regras',
    'crm.score',
    'kanban_universal.quadros_entidade',
  ],
};

const STATUS = CAMPOS.find((campo) => campo.chave === 'status');
const opcao = (key, label, category) => ({ key, label, category, color: null, ativo: true });
const campos = [
  ...CAMPOS.filter((campo) => campo !== STATUS),
  {
    ...STATUS,
    opcoes: ['novo', 'proposta', 'ganho', 'perdido'],
    opcoesLista: [
      opcao('novo', 'Novo', 'aberto'),
      opcao('proposta', 'Proposta', 'aberto'),
      opcao('ganho', 'Ganho', 'ganho'),
      opcao('perdido', 'Perdido', 'perdido'),
    ],
  },
  {
    ...CAMPOS[0],
    id: 'f-empresa',
    chave: 'empresa',
    coluna: 'empresa',
    label: 'Empresa',
    ordem: 7,
  },
];

const estadoInicial = () => ({
  pedidos: [],
  tarefa: null,
  distribuicao: {
    ativo: false,
    fallback: 'rodizio_geral',
    configurado: true,
    regras: ['Leads do site', 'Indicações'].map((nome, i) => ({
      id: `r${i + 1}`,
      nome,
      ativo: true,
      condicoes: [],
      destino: { tipo: 'usuario', id: 'u1' },
    })),
    grupos: [{ id: 'g1', nome: 'Vendas', membros: ['u1'] }],
  },
  score: {
    regras: [],
    faixas: [
      { chave: 'frio', rotulo: 'Frio', minimo: null, maximo: 29, cor: '#3B82F6' },
      { chave: 'morno', rotulo: 'Morno', minimo: 30, maximo: 69, cor: '#F59E0B' },
      { chave: 'quente', rotulo: 'Quente', minimo: 70, maximo: null, cor: '#EF4444' },
    ],
    faixasConfiguradas: false,
    recalculo: null,
  },
  regras: [],
  formulario: {
    id: 'form1',
    nome: 'Ficha de entrada',
    descricao: null,
    ativo: true,
    validadeDias: 7,
    versaoAtual: null,
    alteracoesNaoPublicadas: true,
    atualizadoEm: INSTANTE,
    rascunho: { secoes: [], introducao: null, termo: null, alertas: [] },
    versoes: [],
  },
});

const comId = (itens, prefixo) => itens.map((item, i) => ({ id: `${prefixo}${i + 1}`, ...item }));

/** @returns {unknown} `undefined` = quem responde é `dadosDaTela` */
function dadosDoCrm(estado, metodo, path, corpo) {
  const CONFIG = '/crm/configuracoes';

  if (metodo === 'PUT' && path === `${CONFIG}/distribuicao`) {
    Object.assign(estado.distribuicao, corpo, { regras: comId(corpo.regras, 'nova') });
  }

  if (metodo === 'PUT' && path === `${CONFIG}/score`) {
    estado.score = { ...estado.score, ...corpo, regras: comId(corpo.regras, 's') };
    estado.score.faixas = corpo.faixas.map((faixa, i) => ({ chave: `f${i}`, ...faixa }));
  }

  if (metodo === 'POST' && path === `${CONFIG}/regras`) {
    const alvo = campos.find((campo) => campo.id === corpo.campoId);

    estado.regras.push({ id: 'rc1', ativo: true, sistema: false, alvo, efeito: {}, ...corpo });
  }

  if (metodo === 'PUT' && path === `${CONFIG}/formularios/form1`) {
    Object.assign(estado.formulario, corpo, {
      atualizadoEm: `${INSTANTE}-${estado.pedidos.length}`,
    });
  }

  if (metodo === 'POST' && path === '/crm/leads/l1/atividades') {
    estado.tarefa = { id: 'at1', concluidaEm: null, notas: null, agendadaPara: null, ...corpo };

    return estado.tarefa;
  }

  switch (path) {
    case '/auth/session':
      return { accessToken: 'test-access-token', user: usuario };
    case '/me':
      return usuario;
    case '/crm/leads/fields':
    case `${CONFIG}/campos`:
      return campos;
    case '/crm/atividades/tipos':
      return [opcao('ligacao', 'Ligação', null), opcao('tarefa', 'Tarefa', null)];
    case `${CONFIG}/distribuicao`:
      return estado.distribuicao;
    case `${CONFIG}/score`:
      return estado.score;
    case `${CONFIG}/regras`:
      return estado.regras;
    case `${CONFIG}/formularios`:
      return [estado.formulario];
    case `${CONFIG}/formularios/form1`:
      return estado.formulario;
    case `${CONFIG}/formularios/campos-elegiveis`:
      return [];
    case '/crm/oportunidades/o1':
      return { ...dadosDaTela(path), proximaTarefa: estado.tarefa };
    default:
      return undefined;
  }
}

/**
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<ReturnType<typeof estadoInicial>>} o estado vivo; `pedidos` guarda o que foi gravado
 */
export async function simularApiDoCrm(page) {
  const estado = estadoInicial();

  await page.route(
    ({ pathname }) => pathname.startsWith('/api/'),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const metodo = request.method();
      const path = url.pathname.replace(/^\/api/, '');
      const corpo = metodo === 'GET' ? null : request.postDataJSON();

      if (metodo !== 'GET') {
        estado.pedidos.push({ metodo, path, corpo });
      }

      const data =
        path === '/auth/session' && url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : (dadosDoCrm(estado, metodo, path, corpo) ?? dadosDaTela(path, url.searchParams, corpo));

      await route.fulfill({ json: { statusCode: 200, data } });
    },
  );

  return estado;
}
