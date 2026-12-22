/**
 * @file Lógica pura do expurgo das conversas antigas (S3-F03): quem vê, leitura dos prazos digitados e
 * quando a mudança apaga mais do que hoje (e por isso pede simulação e confirmação).
 */
import { ROLES } from '../../../lib/roles.js';
import { TEXTOS_EXPURGO as T } from './expurgo-textos.js';

/** @param {{ role?: string } | null | undefined} user */
export const podeVerExpurgo = (user) => [ROLES.DONO, ROLES.MASTER].includes(user?.role);

/** @param {{ role?: string } | null | undefined} user */
export const podeMudarExpurgo = (user) => user?.role === ROLES.DONO;

/**
 * @param {string} texto
 * @param {{ minimo: number, maximo: number }} limites
 */
function lerMeses(texto, { minimo, maximo }) {
  const limpo = texto.trim();
  const meses = /^\d{1,4}$/.test(limpo) ? Number(limpo) : Number.NaN;

  return meses >= minimo && meses <= maximo ? meses : null;
}

/**
 * Os prazos digitados, com o erro de cada campo.
 *
 * @param {{ conversa: string, midia: string }} campos
 * @param {{ minimo: number, maximo: number }} limites
 * @returns {{
 *   prazos: { mesesConversa: number, mesesMidia: number } | null,
 *   erros: { conversa?: string, midia?: string },
 * }}
 */
export function lerPrazos({ conversa, midia }, limites) {
  const mesesConversa = lerMeses(conversa, limites);
  const mesesMidia = lerMeses(midia, limites);
  const erros = {};

  if (mesesConversa === null) {
    erros.conversa = T.prazoInvalido(limites);
  }

  if (mesesMidia === null) {
    erros.midia = T.prazoInvalido(limites);
  } else if (mesesConversa !== null && mesesMidia > mesesConversa) {
    erros.midia = T.midiaMaior;
  }

  return Object.keys(erros).length > 0
    ? { prazos: null, erros }
    : { prazos: { mesesConversa, mesesMidia }, erros };
}

/** @typedef {{ mesesConversa: number, mesesMidia: number }} Prazos */

/**
 * @param {Prazos | null | undefined} a
 * @param {Prazos | null | undefined} b
 */
export const mesmosPrazos = (a, b) =>
  Boolean(a && b) && a.mesesConversa === b.mesesConversa && a.mesesMidia === b.mesesMidia;

/**
 * Deixar a limpeza ligada com estes prazos apaga mais do que hoje (ligar ou encurtar)? A mesma regra
 * do back, que responde 409 sem a simulação.
 *
 * @param {Prazos & { ligado: boolean }} atual
 * @param {Prazos} novos
 */
export const apagaMais = (atual, novos) =>
  !atual.ligado || novos.mesesConversa < atual.mesesConversa || novos.mesesMidia < atual.mesesMidia;

/** @param {{ conversas: number, midias: number }} contagens */
export const nadaALimpar = ({ conversas, midias }) => conversas === 0 && midias === 0;
