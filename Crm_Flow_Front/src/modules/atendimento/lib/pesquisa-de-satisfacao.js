/**
 * @file Regras puras da pesquisa de satisfação (S2-F04): limites do texto (espelham o back), os
 * períodos do resumo, a conferência do texto antes de gravar, o erro de campo do back e o texto de
 * cada situação no painel da conversa.
 */
import { TEXTOS_PESQUISA as T } from './pesquisa-de-satisfacao-textos.js';

/** Espelha `LIMITES_DA_PESQUISA` do back (`pesquisa-de-satisfacao/constants.js`). */
export const LIMITES_DA_PESQUISA = Object.freeze({ textoMinimo: 10, textoMaximo: 300 });

/** Períodos aceitos pelo resumo, em dias (o back recusa outros). */
export const PERIODOS_DA_PESQUISA = Object.freeze([7, 30, 90]);
export const PERIODO_PADRAO_DA_PESQUISA = 30;

/** Notas da escala, da maior para a menor (a ordem da distribuição na tela). */
export const NOTAS_DA_PESQUISA = Object.freeze([5, 4, 3, 2, 1]);

/**
 * O erro do texto antes de mandar ao back, ou `null`.
 *
 * @param {string} texto
 */
export function erroDoTexto(texto) {
  const tamanho = texto.trim().length;

  if (tamanho < LIMITES_DA_PESQUISA.textoMinimo) {
    return T.textoCurto(LIMITES_DA_PESQUISA.textoMinimo);
  }

  if (tamanho > LIMITES_DA_PESQUISA.textoMaximo) {
    return T.textoLongo(LIMITES_DA_PESQUISA.textoMaximo);
  }

  return null;
}

/**
 * A mensagem do campo `texto` no erro 400 do back, ou `null`.
 *
 * @param {unknown} erro
 */
export function erroDoTextoNoServidor(erro) {
  const campos = /** @type {any} */ (erro)?.fields ?? /** @type {any} */ (erro)?.error?.fields;
  const mensagem = campos?.texto;

  return Array.isArray(mensagem) ? (mensagem[0] ?? null) : (mensagem ?? null);
}

/**
 * Mudou algo em relação ao que está gravado?
 *
 * @param {{ ativo: boolean, texto: string }} a
 * @param {{ ativo: boolean, texto: string }} b
 */
export function mesmaPesquisa(a, b) {
  return a.ativo === b.ativo && a.texto.trim() === b.texto.trim();
}

/**
 * O corpo do PUT, com a versão lida (trava otimista).
 *
 * @param {{ ativo: boolean, texto: string }} valor
 * @param {number} versaoAtual
 */
export function corpoDaPesquisa(valor, versaoAtual) {
  return { ativo: valor.ativo, texto: valor.texto.trim(), versaoAtual };
}

/**
 * O que o painel mostra da pesquisa da conversa: título curto e, se houver, a nota.
 *
 * @param {import('../api/pesquisa-de-satisfacao.api').PesquisaDaConversa | null | undefined} pesquisa
 * @returns {{ texto: string, nota: number | null } | null}
 */
export function linhaDaPesquisa(pesquisa) {
  if (!pesquisa) {
    return null;
  }

  if (pesquisa.situacao === 'respondida' && typeof pesquisa.nota === 'number') {
    return { texto: T.painel.nota(pesquisa.nota), nota: pesquisa.nota };
  }

  return { texto: T.painel.situacoes[pesquisa.situacao] ?? T.painel.semNota, nota: null };
}

/**
 * A média formatada com uma casa ("4,5"), ou o traço quando não há resposta.
 *
 * @param {number | null | undefined} media
 */
export function mediaFormatada(media) {
  return typeof media === 'number'
    ? media.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    : '—';
}
