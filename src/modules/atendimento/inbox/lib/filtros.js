/**
 * @file Filtros da lista do inbox (INB-03): traduz cada chip para os parâmetros de
 * `GET /atendimento/conversas` e lê o filtro da URL. Funções puras, sem React.
 */
import {
  FILTROS_DA_LISTA,
  MODOS_DO_FILTRO_DE_ETIQUETAS,
  PARAMETRO_DA_BUSCA,
  PARAMETRO_DA_CONVERSA,
  PARAMETRO_DA_FILA,
  PARAMETRO_DAS_ETIQUETAS,
  PARAMETRO_DO_FILTRO,
  PARAMETRO_DO_MODO_DAS_ETIQUETAS,
  STATUS_ATIVAS,
  STATUS_DA_CONVERSA,
} from '../constants.js';

const {
  MINHAS,
  SEM_DONO,
  COM_BOT,
  AGUARDANDO_HUMANO,
  AGUARDANDO_APROVACAO,
  PENDENTES,
  ADIADAS,
  ENCERRADAS,
} = FILTROS_DA_LISTA;

/** Valores aceitos em `?filtro=`; qualquer outro vale como "sem filtro". */
const CHAVES_ACEITAS = Object.freeze(Object.values(FILTROS_DA_LISTA));

/**
 * Os parâmetros da lista para um filtro. `null` (sem chip marcado) é todas as conversas ativas.
 * Os filtros do bot e de responsável sobre as ativas; "encerradas" é só a resolvida.
 *
 * @param {string | null} filtro  uma de `FILTROS_DA_LISTA`, ou `null`
 * @returns {{ escopo: string, recorte?: string, status: string }}
 */
export function parametrosDoFiltro(filtro) {
  const ativas = STATUS_ATIVAS.join(',');

  switch (filtro) {
    case MINHAS:
      return { escopo: 'minhas', status: ativas };
    case SEM_DONO:
      return { escopo: 'sem_dono', status: ativas };
    case COM_BOT:
      return { escopo: 'todas', recorte: 'com_bot', status: ativas };
    case AGUARDANDO_HUMANO:
      return { escopo: 'todas', recorte: 'aguardando_humano', status: ativas };
    case AGUARDANDO_APROVACAO:
      return { escopo: 'todas', recorte: 'aguardando_aprovacao', status: ativas };
    case PENDENTES:
      return { escopo: 'todas', situacao: 'pendente', status: ativas };
    case ADIADAS:
      return { escopo: 'todas', situacao: 'adiada', status: ativas };
    case ENCERRADAS:
      return { escopo: 'todas', status: STATUS_DA_CONVERSA.RESOLVIDA };
    default:
      return { escopo: 'todas', status: ativas };
  }
}

/**
 * O filtro que a URL pede. Valor desconhecido ou ausente vira `null` (sem chip marcado).
 *
 * @param {string | null | undefined} valor  `params.get('filtro')`
 * @returns {string | null}
 */
export function filtroDaUrl(valor) {
  return CHAVES_ACEITAS.includes(valor) ? valor : null;
}

/**
 * O novo valor de `?filtro=` ao clicar num chip: marcado desmarca (volta a `null`).
 *
 * @param {string | null} atual
 * @param {string} clicado
 * @returns {string | null}
 */
export function proximoFiltro(atual, clicado) {
  return atual === clicado ? null : clicado;
}

/**
 * O link (só a query) que abre uma conversa mantendo o filtro marcado: a lista e os atalhos J/K
 * abrem a conversa sem tirar o chip.
 *
 * @param {string} conversaId
 * @param {string | null} filtro
 * @param {{ ids: string[], modo: string } | null} [etiquetas]  o filtro por etiqueta (INB-20)
 * @param {string | null} [busca]  o texto da busca (S2-G04), que não some ao abrir a conversa
 * @param {string | null} [fila]  o filtro por fila (S3-C06)
 */
export function linkDaConversa(conversaId, filtro, etiquetas = null, busca = null, fila = null) {
  const query = new URLSearchParams();

  if (filtro) {
    query.set(PARAMETRO_DO_FILTRO, filtro);
  }

  if (etiquetas?.ids?.length) {
    query.set(PARAMETRO_DAS_ETIQUETAS, etiquetas.ids.join(','));

    if (etiquetas.ids.length > 1 && etiquetas.modo === MODOS_DO_FILTRO_DE_ETIQUETAS.E) {
      query.set(PARAMETRO_DO_MODO_DAS_ETIQUETAS, etiquetas.modo);
    }
  }

  if (busca) {
    query.set(PARAMETRO_DA_BUSCA, busca);
  }

  if (fila) {
    query.set(PARAMETRO_DA_FILA, fila);
  }

  query.set(PARAMETRO_DA_CONVERSA, conversaId);

  return `?${query}`;
}

/**
 * O caminho da lista sem conversa aberta (o "voltar" do celular), com o filtro e as etiquetas.
 *
 * @param {string} base
 * @param {string | null} filtro
 * @param {{ ids: string[], modo: string } | null} [etiquetas]
 * @param {string | null} [busca]
 */
export function caminhoDaLista(base, filtro, etiquetas = null, busca = null, fila = null) {
  const query = new URLSearchParams(linkDaConversa('', filtro, etiquetas, busca, fila).slice(1));

  query.delete(PARAMETRO_DA_CONVERSA);

  const texto = query.toString();

  return texto ? `${base}?${texto}` : base;
}

const ID_DE_FILA = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu;

/**
 * A fila que a URL pede; valor que não é um id vira `null` (o back recusaria com 400).
 *
 * @param {string | null | undefined} valor  `params.get('fila')`
 * @returns {string | null}
 */
export function filaDaUrl(valor) {
  return ID_DE_FILA.test(valor ?? '') ? valor : null;
}
