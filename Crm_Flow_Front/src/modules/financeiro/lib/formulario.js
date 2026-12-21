/**
 * @file Ajudantes dos formulários do financeiro: o erro de cada campo (cliente primeiro, depois o
 * `fields` do 400 do back) e as opções de select a partir de um mapa de rótulos.
 */
import { getFieldError } from '../../../services/api-error.js';

/**
 * @param {Record<string, string>} errosLocais
 * @param {unknown} erroDaApi
 * @returns {(chave: string) => string | null}
 */
export function erroDoCampo(errosLocais, erroDaApi) {
  return (chave) => errosLocais?.[chave] ?? (erroDaApi ? getFieldError(erroDaApi, chave) : null);
}

/** Objeto de rótulos → opções do select. @param {Record<string, string>} rotulos */
export function opcoesDe(rotulos) {
  return Object.entries(rotulos).map(([valor, rotulo]) => ({ valor, rotulo }));
}
