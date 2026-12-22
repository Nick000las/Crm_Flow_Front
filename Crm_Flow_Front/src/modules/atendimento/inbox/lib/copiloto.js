/**
 * @file Regras puras do copiloto do atendente (S2-G01, S2-G02): quem usa, quando cada botão vale
 * e o texto do motivo quando a IA não devolveu nada.
 */
import { PAPEIS_DO_ENVIO } from '../constants.js';
import { TEXTOS_COPILOTO as T } from './copiloto-textos.js';

/** DONO e OPERADOR (o MASTER lê o inbox, mas não gasta a IA da empresa). @param {string | undefined} papel */
export const podeUsarCopiloto = (papel) => PAPEIS_DO_ENVIO.includes(papel);

/** A sugestão escreve no campo: só com ele vazio, para nunca apagar o que a pessoa digitou. @param {string} texto */
export const podeSugerir = (texto) => texto.trim().length === 0;

/** Melhorar parte do que a pessoa escreveu. @param {string} texto */
export const podeMelhorar = (texto) => texto.trim().length > 0;

/** Os limites da pergunta à base, os mesmos do back. */
export const PERGUNTA_A_BASE = Object.freeze({ MIN: 6, MAX: 300 });

/** @param {string} pergunta */
export const podeConsultar = (pergunta) => pergunta.trim().length >= PERGUNTA_A_BASE.MIN;

/**
 * A resposta da base entra no campo sem apagar o que já estava escrito.
 *
 * @param {string} texto  o que está no campo
 * @param {string} resposta
 */
export const comRespostaDaBase = (texto, resposta) =>
  texto.trim() ? `${texto.trimEnd()}\n${resposta}` : resposta;

/**
 * A mensagem para a resposta sem texto.
 *
 * @param {{ motivo?: string } | undefined} resposta
 */
export const textoDoMotivo = (resposta) =>
  T.motivos[/** @type {keyof typeof T.motivos} */ (resposta?.motivo)] ?? T.motivoPadrao;
