/**
 * @file Formatação pura de tamanhos de arquivo em base decimal (1 GB = 10^9 bytes) para cotas de armazenamento.
 */
/**
 * Tamanho de arquivo em **base decimal** (1 GB = 10⁹ bytes), a mesma da
 * cota de armazenamento (B5). Puro.
 */

const MB = 1e6;
const GB = 1e9;
const VAZIO = '—';

const numero = (valor) => (typeof valor === 'number' && Number.isFinite(valor) ? valor : null);

const formatar = (valor, casas) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(valor);

/**
 * MB abaixo de 1 GB (até 1 casa), GB a partir dele (até 2 casas). Um
 * arquivo pequeno não some como "0 MB": vira "< 0,1 MB".
 *
 * @param {unknown} bytes
 */
export function formatarBytes(bytes) {
  const valor = numero(bytes);

  if (valor === null || valor < 0) {
    return VAZIO;
  }

  if (valor >= GB) {
    return `${formatar(valor / GB, 2)} GB`;
  }

  if (valor > 0 && valor < MB / 10) {
    return `< ${formatar(0.1, 1)} MB`;
  }

  return `${formatar(valor / MB, 1)} MB`;
}
