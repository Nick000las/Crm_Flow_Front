/**
 * @file Ajudas de texto e desenho dos carrosséis. Só medida e tipografia: a composição é de cada um.
 */
import { criar, frase } from '../../palco/pecas.js';

export const COR = {
  tinta: '#0f1b33',
  ardosia: '#3b4a63',
  nevoa: '#f4f6fa',
  branco: '#ffffff',
  azul: '#2d5bff',
  turquesa: '#12a594',
  violeta: '#7a5af8',
  ambar: '#f5a623',
  coral: '#f2665c',
  folha: '#3fae5a',
  claro: '#c3cde0',
};

/** Margem lateral comum: fica dentro do recorte 3:4 da grade do perfil. */
export const MARGEM = 84;

export function titulo(palco, texto, estilo = {}) {
  return frase(palco, texto, {
    left: MARGEM,
    top: MARGEM,
    width: 1080 - MARGEM * 2,
    fontSize: 96,
    color: COR.tinta,
    ...estilo,
  }).el;
}

export function corpo(palco, html, estilo = {}) {
  return criar(palco, {
    classe: 'abs txt',
    html,
    left: MARGEM,
    width: 1080 - MARGEM * 2,
    color: COR.ardosia,
    fontFamily: 'Inter',
    fontSize: 44,
    fontWeight: 500,
    lineHeight: 1.36,
    letterSpacing: '-0.012em',
    textWrap: 'pretty',
    ...estilo,
  });
}

/** Desenho vetorial no tamanho da lâmina. */
export function desenho(palco, conteudo, estilo = {}) {
  return criar(palco, {
    classe: 'abs',
    left: 0,
    top: 0,
    html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" style="display:block">${conteudo}</svg>`,
    ...estilo,
  });
}

/** Bloco de cor. */
export function bloco(palco, left, top, width, height, background, estilo = {}) {
  return criar(palco, { classe: 'abs', left, top, width, height, background, ...estilo });
}
