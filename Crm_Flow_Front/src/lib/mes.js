/**
 * @file Validação e formatação puras de competências mensais no formato `AAAA-MM`.
 */
/**
 * Mês `AAAA-MM` (B7 e afins). Puro.
 */

const MES = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "AAAA-MM" válido. @param {unknown} valor */
export function ehMes(valor) {
  return typeof valor === 'string' && MES.test(valor);
}

/** "2026-11" → "novembro de 2026". @param {string} mes */
export function textoDoMes(mes) {
  const partes = MES.exec(mes ?? '');

  if (!partes) {
    return mes ?? '';
  }

  // Dia 15 ao meio-dia em UTC: nenhum fuso troca o mês.
  const data = new Date(Date.UTC(Number(partes[1]), Number(partes[2]) - 1, 15, 12));

  return new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(data);
}
