/**
 * @file Regras puras do editor de funil: quem vê o lápis, a URL `?editar=funil`, as abas, o texto
 * dos dias para esfriar e as automações de pós-venda que saem ou chegam ao funil.
 */
import { podeVer } from '../../../lib/acesso.js';
import { PAPEIS_GESTAO } from '../constants.js';

export const PARAM_EDITAR = 'editar';
export const VALOR_EDITAR_FUNIL = 'funil';

export const ABAS_DO_EDITOR = Object.freeze({
  ETAPAS: 'etapas',
  CARTAO: 'cartao',
  AUTOMACOES: 'automacoes',
  ACESSO: 'acesso',
});

/** Ordem e rótulo das abas do editor. */
export const ROTULOS_ABAS_DO_EDITOR = Object.freeze([
  { valor: ABAS_DO_EDITOR.ETAPAS, rotulo: 'Etapas' },
  { valor: ABAS_DO_EDITOR.CARTAO, rotulo: 'Cartão' },
  { valor: ABAS_DO_EDITOR.AUTOMACOES, rotulo: 'Automações' },
  { valor: ABAS_DO_EDITOR.ACESSO, rotulo: 'Acesso' },
]);

/**
 * O lápis do quadro é só da gestão (DONO e MASTER). É UX: o back valida de verdade.
 *
 * @param {{ role?: string } | null | undefined} user
 */
export function podeGerirFunil(user) {
  return podeVer({ roles: PAPEIS_GESTAO }, user);
}

/** @param {string} search `location.search`, com ou sem `?` */
export function editorAbertoNaUrl(search) {
  return new URLSearchParams(search).get(PARAM_EDITAR) === VALOR_EDITAR_FUNIL;
}

/**
 * Acrescenta `?editar=funil` e preserva o resto (busca, filtro, `?pipeline=`).
 *
 * @param {string} search
 * @returns {string} `?…`
 */
export function searchComEditor(search) {
  const params = new URLSearchParams(search);

  params.set(PARAM_EDITAR, VALOR_EDITAR_FUNIL);

  return `?${params}`;
}

/**
 * Tira só o `editar`. Sem mais nada na URL, devolve texto vazio.
 *
 * @param {string} search
 * @returns {string} `?…` ou ``
 */
export function searchSemEditor(search) {
  const params = new URLSearchParams(search);

  params.delete(PARAM_EDITAR);

  const resto = params.toString();

  return resto ? `?${resto}` : '';
}

/**
 * Dias para esfriar de uma etapa. O back ainda pode não mandar `staleDays`: ausente ou `null`
 * não vira "0 dias", simplesmente não aparece.
 *
 * @param {number | null | undefined} staleDays
 * @returns {string | null}
 */
export function textoDeEsfriar(staleDays) {
  if (typeof staleDays !== 'number' || !Number.isFinite(staleDays) || staleDays <= 0) {
    return null;
  }

  return `Esfria após ${staleDays} ${staleDays === 1 ? 'dia' : 'dias'}`;
}

/**
 * O que a automação de pós-venda diz a respeito deste funil: ele recebe vendas ganhas de uma
 * origem (é o destino, e a regra mora nele) e/ou envia as suas para outros funis ativos
 * (é a origem). Quem monta a frase é `resumoDaAutomacao`.
 *
 * @param {import('../api/pipelines.api').Pipeline} pipeline
 * @param {import('../api/pipelines.api').Pipeline[]} pipelines
 * @returns {{
 *   recebe: boolean,
 *   destinos: import('../api/pipelines.api').Pipeline[],
 * }}
 */
export function automacoesDoFunil(pipeline, pipelines) {
  return {
    recebe: Boolean(pipeline.automacao?.ativa),
    destinos: pipelines.filter(
      (item) =>
        item.id !== pipeline.id && item.automacao?.ativa && item.automacao.origemId === pipeline.id,
    ),
  };
}
