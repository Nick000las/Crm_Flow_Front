/**
 * @file Regras puras do gerador de link de WhatsApp com origem: número do canal, mensagem, código
 * de origem, validação e montagem do `wa.me` (S2-E05, CAN-06).
 */
import { codigoDeOrigemValido, normalizarCodigoDeOrigem } from '../../../lib/origem-whatsapp.js';
import { TEXTOS_LINK_WHATSAPP as T } from './link-whatsapp-textos.js';

/**
 * O link `https://wa.me/<número>?text=<mensagem> [origem:<código>]`. O cliente abre o WhatsApp com
 * a mensagem pronta; ao enviar, o back lê o código, tira o marcador do texto que o atendente vê e
 * grava a origem na pessoa e na oportunidade. O marcador vai no fim, depois da mensagem.
 *
 * @typedef {{ numero: string, mensagem: string, origem: string }} ValoresDoLink
 */

export const TAMANHO_MAXIMO_DA_MENSAGEM = 300;

export const MENSAGEM_PADRAO = 'Olá! Quero saber mais.';

const MINIMO_DE_DIGITOS = 10;
const MAXIMO_DE_DIGITOS = 15;
const DDI_BRASIL = '55';
/** DDD + número, sem o código do país (10 ou 11 dígitos). */
const TAMANHO_NACIONAL = new Set([10, 11]);

/**
 * Só dígitos do número do canal, com o código do país. Número de 10 ou 11 dígitos sem `+` é
 * nacional (DDD + número): ganha o `55`. Fora de 10 a 15 dígitos: vazio.
 *
 * @param {unknown} texto  ex.: `+55 11 99999-0000`
 * @returns {string}
 */
export function numeroDoLink(texto) {
  const digitos = typeof texto === 'string' ? texto.replace(/\D/g, '') : '';
  const comMais = typeof texto === 'string' && texto.trim().startsWith('+');
  const completo =
    !comMais && TAMANHO_NACIONAL.has(digitos.length) ? `${DDI_BRASIL}${digitos}` : digitos;

  return completo.length >= MINIMO_DE_DIGITOS && completo.length <= MAXIMO_DE_DIGITOS
    ? completo
    : '';
}

/** @param {{ numeroExibicao?: string | null } | null | undefined} canal @returns {ValoresDoLink} */
export function valoresIniciaisDoLink(canal) {
  return {
    numero: numeroDoLink(canal?.numeroExibicao),
    mensagem: MENSAGEM_PADRAO,
    origem: '',
  };
}

/**
 * @param {ValoresDoLink} valores
 * @returns {Record<string, string>} campo → mensagem (vazio: tudo certo)
 */
export function validarLink(valores) {
  const erros = {};
  const numero = valores.numero.replace(/\D/g, '');
  const mensagem = valores.mensagem.trim();

  if (!numeroDoLink(numero)) {
    erros.numero = T.erroNumero;
  }

  if (mensagem.length === 0) {
    erros.mensagem = T.erroMensagemVazia;
  } else if (mensagem.length > TAMANHO_MAXIMO_DA_MENSAGEM) {
    erros.mensagem = T.erroMensagemLonga(TAMANHO_MAXIMO_DA_MENSAGEM);
  }

  if (valores.origem.trim().length === 0) {
    erros.origem = T.erroOrigemVazia;
  } else if (!codigoDeOrigemValido(normalizarCodigoDeOrigem(valores.origem))) {
    erros.origem = T.erroOrigemInvalida;
  }

  return erros;
}

/**
 * O link pronto, ou `null` se algo for inválido.
 *
 * @param {ValoresDoLink} valores
 * @returns {string | null}
 */
export function montarLink(valores) {
  if (Object.keys(validarLink(valores)).length > 0) {
    return null;
  }

  const codigo = normalizarCodigoDeOrigem(valores.origem);
  const texto = `${valores.mensagem.trim()} [origem:${codigo}]`;

  return `https://wa.me/${numeroDoLink(valores.numero)}?text=${encodeURIComponent(texto)}`;
}
