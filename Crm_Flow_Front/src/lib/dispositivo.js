/**
 * @file Resumo legível de um User-Agent cru ("Chrome · Windows") para o log de acessos do painel.
 * Heurística simples: o texto completo fica no `title` da célula.
 */

const NAVEGADORES = [
  ['Edge', /Edg(e|A|iOS)?\//],
  ['Opera', /OPR\//],
  ['Firefox', /Firefox\/|FxiOS\//],
  ['Chrome', /Chrome\/|CriOS\//],
  ['Safari', /Safari\//],
];

const SISTEMAS = [
  ['iOS', /iPhone|iPad|iPod/],
  ['Android', /Android/],
  ['Windows', /Windows/],
  ['macOS', /Mac OS X|Macintosh/],
  ['Linux', /Linux/],
];

/** @param {string | null | undefined} userAgent */
export function resumirDispositivo(userAgent) {
  const texto = String(userAgent ?? '').trim();

  if (!texto) {
    return '—';
  }

  const navegador = NAVEGADORES.find(([, regra]) => regra.test(texto))?.[0];
  const sistema = SISTEMAS.find(([, regra]) => regra.test(texto))?.[0];

  if (!navegador && !sistema) {
    return 'Outro dispositivo';
  }

  return [navegador, sistema].filter(Boolean).join(' · ');
}
