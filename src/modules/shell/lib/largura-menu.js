/**
 * @file Largura do menu lateral no desktop: limites, teclas, o ponto em que arrastar recolhe e a
 * última largura lembrada no navegador.
 */
import { lerPreferencia, salvarPreferencia } from '../../../lib/preferencia-local.js';

export const CHAVE_LARGURA_MENU = 'flow-crm:menu-largura';
export const LARGURA_MENU = Object.freeze({ MINIMA: 208, PADRAO: 256, MAXIMA: 400, PASSO: 16 });
/** Arrastar para menos disto recolhe o menu; entre isto e a mínima, fica na mínima. */
export const LARGURA_QUE_RECOLHE = 160;

/** @param {unknown} valor */
export function limitarLargura(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    return LARGURA_MENU.PADRAO;
  }

  return Math.min(LARGURA_MENU.MAXIMA, Math.max(LARGURA_MENU.MINIMA, Math.round(valor)));
}

/**
 * A largura que a tecla pede, ou `null` se a tecla não é do separador.
 *
 * @param {string} tecla
 * @param {number} atual
 */
export function larguraPorTecla(tecla, atual) {
  const alvos = {
    ArrowLeft: atual - LARGURA_MENU.PASSO,
    ArrowRight: atual + LARGURA_MENU.PASSO,
    Home: LARGURA_MENU.MINIMA,
    End: LARGURA_MENU.MAXIMA,
    Enter: LARGURA_MENU.PADRAO,
  };

  return tecla in alvos ? limitarLargura(alvos[tecla]) : null;
}

export const lerLargura = () => limitarLargura(lerPreferencia(CHAVE_LARGURA_MENU));

/** @param {number} largura */
export const salvarLargura = (largura) =>
  salvarPreferencia(CHAVE_LARGURA_MENU, limitarLargura(largura));
