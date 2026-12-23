/**
 * @file O caminho da ficha (e do painel) até o card do negócio no quadro (S2-006): se o negócio
 * tem card, para qual quadro ele leva (o funil certo e, se ganho ou perdido, a visão "Ganhos /
 * Perdidos"), o card que fica em destaque ao chegar e se o quadro atrás do painel já é o dele.
 */
import { ROTAS_CRM } from '../rotas.js';
import { lerFechados, lerFunil, lerVisao, PARAM_NEGOCIOS, VISOES } from './negocios-url.js';

/** Chave do `state` da rota que destaca um card no quadro ao chegar. */
export const CHAVE_CARD_EM_DESTAQUE = 'cardEmDestaque';

const CATEGORIAS_FECHADAS = new Set(['ganho', 'perdido']);

/**
 * Ganho e perdido não são colunas do quadro: só aparecem na visão "Ganhos / Perdidos". Sem a
 * categoria (o papel não vê a etapa), o card está numa etapa aberta.
 *
 * @param {{ categoria?: string | null }} oportunidade
 */
export const estaFechada = (oportunidade) => CATEGORIAS_FECHADAS.has(oportunidade.categoria ?? '');

/**
 * O negócio tem card em algum quadro que este papel abre? Arquivado ou na lixeira não tem; funil
 * desativado ou oculto (a listagem já tira os ocultos do OPERADOR) também não.
 *
 * @param {{ pipelineId?: string | null, arquivadaEm?: string | null, excluidaEm?: string | null } | null | undefined} oportunidade
 * @param {{ id: string, ativo?: boolean }[] | null | undefined} pipelines
 */
export function temCardNoQuadro(oportunidade, pipelines) {
  if (!oportunidade?.pipelineId || oportunidade.arquivadaEm || oportunidade.excluidaEm) {
    return false;
  }

  return Boolean((pipelines ?? []).find((item) => item.id === oportunidade.pipelineId)?.ativo);
}

/**
 * Para onde leva "Ver no quadro": Negócios no funil do negócio, com o card em destaque.
 *
 * @param {{ id: string, pipelineId: string, categoria?: string | null }} oportunidade
 * @returns {{ to: { pathname: string, search: string }, state: Record<string, string> }}
 */
export function destinoDoCardNoQuadro(oportunidade) {
  const params = new URLSearchParams({ [PARAM_NEGOCIOS.FUNIL]: oportunidade.pipelineId });

  if (estaFechada(oportunidade)) {
    params.set(PARAM_NEGOCIOS.FECHADOS, '1');
  }

  return {
    to: { pathname: ROTAS_CRM.NEGOCIOS, search: `?${params}` },
    state: { [CHAVE_CARD_EM_DESTAQUE]: oportunidade.id },
  };
}

/**
 * O quadro atrás do painel já mostra o card deste negócio? Só na visão Quadro, no funil dele e com
 * a visão de fechados certa. Quando não, o painel oferece "Ver no quadro".
 *
 * @param {string} search `?…` da localização
 * @param {{ pipelineId: string, categoria?: string | null }} oportunidade
 * @param {string | null | undefined} funilPrincipalId o funil que abre sem `?pipeline=`
 */
export function quadroMostraOCard(search, oportunidade, funilPrincipalId) {
  const params = new URLSearchParams(search);

  if (lerVisao(params) !== VISOES.QUADRO) {
    return false;
  }

  if ((lerFunil(params) ?? funilPrincipalId) !== oportunidade.pipelineId) {
    return false;
  }

  return lerFechados(params) === estaFechada(oportunidade);
}

/**
 * O card que a rota pede para destacar, se houver.
 *
 * @param {unknown} state `location.state`
 * @returns {string | null}
 */
export function cardEmDestaque(state) {
  const valor =
    state && typeof state === 'object'
      ? /** @type {Record<string, unknown>} */ (state)[CHAVE_CARD_EM_DESTAQUE]
      : null;

  return typeof valor === 'string' && valor ? valor : null;
}
