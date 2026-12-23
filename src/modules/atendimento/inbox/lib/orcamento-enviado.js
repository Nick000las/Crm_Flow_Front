/**
 * @file Rótulo "Orçamento nº X enviado" na bolha do PDF que o bot mandou (S2-D04). O número vem do
 * back (`mensagem.orcamentoEnviado`, do vínculo do bot com o orçamento); sem ele, sem rótulo.
 */

export const TEXTOS_ORCAMENTO_ENVIADO = Object.freeze({
  rotulo: (numero) => `Orçamento nº ${numero} enviado`,
  semNumero: 'Orçamento enviado',
});

/**
 * @param {{ numero?: number | null } | null | undefined} orcamentoEnviado
 * @returns {string | null}
 */
export function rotuloDoOrcamentoEnviado(orcamentoEnviado) {
  if (!orcamentoEnviado) {
    return null;
  }

  const { numero } = orcamentoEnviado;

  return Number.isInteger(numero) && numero > 0
    ? TEXTOS_ORCAMENTO_ENVIADO.rotulo(numero)
    : TEXTOS_ORCAMENTO_ENVIADO.semNumero;
}
