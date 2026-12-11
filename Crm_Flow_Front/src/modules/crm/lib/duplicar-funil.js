/**
 * @file Regras puras de "Duplicar funil" (S2-018): o que a cópia leva, para onde a tela vai depois
 * de duplicar e o aviso. O limite do plano vem da API (`estadoDoLimite`).
 */
import { ROTAS_CRM } from '../rotas.js';
import { searchDoFunilCriado } from './modelos-de-funil.js';

export const TEXTO_DO_QUE_A_COPIA_LEVA =
  'A cópia leva as etapas (cor, categoria, probabilidade e dias), a visibilidade e a automação, desligada. Regras de campo e layout do cartão são da empresa e não mudam.';

/** @param {string} nome nome do funil criado, como o back o devolveu */
export const avisoDeFunilDuplicado = (nome) => `Funil "${nome}" criado. Revise e ajuste as etapas.`;

/**
 * Em Configurações → Funis: seleciona a cópia e abre o editor (`?pipeline=<id>&editar=funil`).
 *
 * @param {string} search
 * @param {string} copiaId
 */
export const searchDaCopia = (search, copiaId) => searchDoFunilCriado(search, copiaId);

/**
 * No quadro: vai para o quadro da cópia com o editor aberto.
 *
 * @param {string} copiaId
 */
export const rotaDaCopiaNoQuadro = (copiaId) => `${ROTAS_CRM.quadro(copiaId)}?editar=funil`;
