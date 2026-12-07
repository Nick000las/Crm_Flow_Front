/**
 * @file Memória local de "vi a última mensagem desta conversa", por usuário, em `localStorage`.
 * O back ainda não manda contagem de não lidas: é daqui que sai o contador do menu.
 */
import { lerPreferencia, salvarPreferencia } from '../../../../lib/preferencia-local.js';
import { CHAVE_DAS_VISTAS } from '../avisos-constants.js';
import { registrarVista } from './avisos.js';

const VAZIO = Object.freeze({});
const memoria = new Map();
const ouvintes = new Set();

/** @param {string} usuarioId */
function leitura(usuarioId) {
  if (!memoria.has(usuarioId)) {
    const salvo = lerPreferencia(`${CHAVE_DAS_VISTAS}${usuarioId}`);

    memoria.set(
      usuarioId,
      salvo && typeof salvo === 'object' && !Array.isArray(salvo) ? salvo : VAZIO,
    );
  }

  return memoria.get(usuarioId);
}

/** @param {string | undefined} usuarioId */
export function lerVistas(usuarioId) {
  return usuarioId ? leitura(usuarioId) : VAZIO;
}

/**
 * @param {string | undefined} usuarioId
 * @param {string} conversaId
 * @param {string} mensagemId
 */
export function marcarVista(usuarioId, conversaId, mensagemId) {
  if (!usuarioId) {
    return;
  }

  const atual = leitura(usuarioId);
  const proximo = registrarVista(atual, conversaId, mensagemId);

  if (proximo === atual) {
    return;
  }

  memoria.set(usuarioId, proximo);
  salvarPreferencia(`${CHAVE_DAS_VISTAS}${usuarioId}`, proximo);
  ouvintes.forEach((ouvinte) => ouvinte());
}

/** @param {() => void} ouvinte */
export function assinarVistas(ouvinte) {
  ouvintes.add(ouvinte);

  return () => ouvintes.delete(ouvinte);
}
