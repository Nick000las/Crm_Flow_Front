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

/**
 * A mensagem para a resposta sem texto.
 *
 * @param {{ motivo?: string } | undefined} resposta
 */
export const textoDoMotivo = (resposta) =>
  T.motivos[/** @type {keyof typeof T.motivos} */ (resposta?.motivo)] ?? T.motivoPadrao;
