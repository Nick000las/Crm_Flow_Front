/**
 * @file Estado de CRM › Negócios na URL: a visão (`?visao=quadro|lista`), o funil (`?pipeline=`) e
 * os filtros da lista. Busca (`q`), página e tamanho são os da lista de pessoas (`url-state.js`) e
 * seguem intactos ao trocar de visão. Também traduz as rotas antigas (`/kanban/pipeline/*`,
 * `/crm/funil`) para a nova.
 */
import { ROTAS_CRM } from '../rotas.js';

export const VISOES = Object.freeze({ QUADRO: 'quadro', LISTA: 'lista' });

/** Parâmetros próprios de Negócios. `q`, `pagina` e `tamanho` são de `url-state.js`. */
export const PARAM_NEGOCIOS = Object.freeze({
  VISAO: 'visao',
  FUNIL: 'pipeline',
  ETAPA: 'etapa',
  STATUS: 'status',
  RESPONSAVEL: 'responsavel',
  FAIXA: 'faixa',
  ORDEM: 'ordem',
  DIRECAO: 'direcao',
  FECHADOS: 'fechados',
});

const PARAM_BUSCA = 'q';
const PARAM_PAGINA = 'pagina';

/** Ordem da lista: a última atualização, mais recente primeiro (a do back). */
export const ORDEM_PADRAO_DA_LISTA = Object.freeze({ campo: 'atualizadoEm', direcao: 'desc' });

const DIRECOES = new Set(['asc', 'desc']);
const CATEGORIAS = new Set(['aberto', 'ganho', 'perdido']);

/**
 * @typedef {{
 *   etapa: string,
 *   categoria: string,
 *   responsavel: string,
 *   faixaPontuacao: string,
 *   ordem: string,
 *   direcao: 'asc' | 'desc',
 * }} FiltrosDaLista  vazio = sem filtro
 */

/** @type {FiltrosDaLista} */
export const FILTROS_DA_LISTA_VAZIOS = Object.freeze({
  etapa: '',
  categoria: '',
  responsavel: '',
  faixaPontuacao: '',
  ordem: ORDEM_PADRAO_DA_LISTA.campo,
  direcao: /** @type {'desc'} */ (ORDEM_PADRAO_DA_LISTA.direcao),
});

/**
 * Valor inválido cai no padrão: o link pode ter sido editado à mão.
 *
 * @param {URLSearchParams} params
 */
export function lerVisao(params) {
  return params.get(PARAM_NEGOCIOS.VISAO) === VISOES.LISTA ? VISOES.LISTA : VISOES.QUADRO;
}

/**
 * A visão "Ganhos / Perdidos" do quadro (S2-014): `?fechados=1`.
 *
 * @param {URLSearchParams} params
 */
export const lerFechados = (params) => params.get(PARAM_NEGOCIOS.FECHADOS) === '1';

/**
 * @param {URLSearchParams} params
 * @returns {string | null} `null` = o funil principal
 */
export function lerFunil(params) {
  return params.get(PARAM_NEGOCIOS.FUNIL)?.trim() || null;
}

/**
 * @param {URLSearchParams} params
 * @returns {FiltrosDaLista}
 */
export function lerFiltrosDaLista(params) {
  const categoria = params.get(PARAM_NEGOCIOS.STATUS) ?? '';
  const direcao = params.get(PARAM_NEGOCIOS.DIRECAO) ?? '';

  return {
    etapa: params.get(PARAM_NEGOCIOS.ETAPA)?.trim() ?? '',
    categoria: CATEGORIAS.has(categoria) ? categoria : '',
    responsavel: params.get(PARAM_NEGOCIOS.RESPONSAVEL)?.trim() ?? '',
    faixaPontuacao: params.get(PARAM_NEGOCIOS.FAIXA)?.trim() ?? '',
    ordem: params.get(PARAM_NEGOCIOS.ORDEM)?.trim() || FILTROS_DA_LISTA_VAZIOS.ordem,
    direcao: DIRECOES.has(direcao)
      ? /** @type {'asc' | 'desc'} */ (direcao)
      : FILTROS_DA_LISTA_VAZIOS.direcao,
  };
}

/** @param {URLSearchParams} params @param {string} nome @param {string} valor @param {string} padrao */
function definirOuRemover(params, nome, valor, padrao) {
  if (valor === padrao) {
    params.delete(nome);
  } else {
    params.set(nome, valor);
  }
}

/**
 * Escreve visão, funil e filtros da lista omitindo o que é padrão (o link fica limpo) e
 * preservando todo o resto (`q`, `f`, `pagina`, `editar`…). Mudar um filtro ou a ordem volta para
 * a primeira página; trocar de funil leva embora a etapa, que é de um funil só.
 *
 * @param {URLSearchParams} atuais
 * @param {Partial<FiltrosDaLista> & { visao?: string, funil?: string | null, pagina?: number, fechados?: boolean }} mudancas
 * @returns {URLSearchParams}
 */
export function escreverNegocios(atuais, mudancas) {
  const proximos = new URLSearchParams(atuais);
  const filtros = { ...lerFiltrosDaLista(atuais), ...mudancas };
  const mudouFiltro = [
    'etapa',
    'categoria',
    'responsavel',
    'faixaPontuacao',
    'ordem',
    'direcao',
  ].some((chave) => chave in mudancas);

  if ('visao' in mudancas) {
    definirOuRemover(proximos, PARAM_NEGOCIOS.VISAO, mudancas.visao ?? '', VISOES.QUADRO);
  }

  if ('fechados' in mudancas) {
    definirOuRemover(proximos, PARAM_NEGOCIOS.FECHADOS, mudancas.fechados ? '1' : '', '');
  }

  if ('funil' in mudancas) {
    definirOuRemover(proximos, PARAM_NEGOCIOS.FUNIL, mudancas.funil ?? '', '');
    proximos.delete(PARAM_NEGOCIOS.ETAPA);
    filtros.etapa = '';
  }

  definirOuRemover(proximos, PARAM_NEGOCIOS.ETAPA, filtros.etapa, '');
  definirOuRemover(proximos, PARAM_NEGOCIOS.STATUS, filtros.categoria, '');
  definirOuRemover(proximos, PARAM_NEGOCIOS.RESPONSAVEL, filtros.responsavel, '');
  definirOuRemover(proximos, PARAM_NEGOCIOS.FAIXA, filtros.faixaPontuacao, '');
  definirOuRemover(proximos, PARAM_NEGOCIOS.ORDEM, filtros.ordem, FILTROS_DA_LISTA_VAZIOS.ordem);

  definirOuRemover(
    proximos,
    PARAM_NEGOCIOS.DIRECAO,
    filtros.direcao,
    FILTROS_DA_LISTA_VAZIOS.direcao,
  );

  if ('pagina' in mudancas) {
    definirOuRemover(proximos, PARAM_PAGINA, String(mudancas.pagina), '1');
  } else if (mudouFiltro || 'funil' in mudancas) {
    proximos.delete(PARAM_PAGINA);
  }

  return proximos;
}

/**
 * Trocar de funil leva só a visão e a busca: o resto (filtro por campo, etapa, página) é do funil
 * que ficou para trás. O editor também fecha.
 *
 * @param {URLSearchParams} atuais
 * @param {string} funilId
 * @returns {URLSearchParams}
 */
export function paramsAoTrocarDeFunil(atuais, funilId) {
  const proximos = new URLSearchParams();

  for (const nome of [PARAM_NEGOCIOS.VISAO, PARAM_BUSCA]) {
    if (atuais.has(nome)) {
      proximos.set(nome, atuais.get(nome) ?? '');
    }
  }

  proximos.set(PARAM_NEGOCIOS.FUNIL, funilId);

  return proximos;
}

/**
 * A mesma tela em outra visão, com busca e filtros no lugar.
 *
 * @param {string} search `?…` da localização
 * @param {string} visao
 * @returns {string} `?…` ou texto vazio
 */
export function searchDaVisao(search, visao) {
  const texto = escreverNegocios(new URLSearchParams(search), { visao }).toString();

  return texto ? `?${texto}` : '';
}

/**
 * Para onde vai uma rota antiga: `/kanban/pipeline/:quadroRef[/leads/:leadId]` e `/crm/funil`.
 * O funil vira `?pipeline=`; o `search` de origem (busca, filtro, `editar`) segue como está. O
 * `state` quem preserva é o `<Navigate>`.
 *
 * @param {{ quadroRef?: string, leadId?: string, search?: string }} rota
 * @returns {{ pathname: string, search: string }}
 */
export function destinoDaRotaAntiga({ quadroRef, leadId, search = '' }) {
  const params = new URLSearchParams(search);

  if (quadroRef) {
    params.set(PARAM_NEGOCIOS.FUNIL, quadroRef);
  }

  const texto = params.toString();

  return {
    pathname: leadId
      ? `${ROTAS_CRM.NEGOCIOS}/leads/${encodeURIComponent(leadId)}`
      : ROTAS_CRM.NEGOCIOS,
    search: texto ? `?${texto}` : '',
  };
}
