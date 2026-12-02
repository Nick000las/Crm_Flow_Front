/**
 * @file Funções puras de formatação, classificação de nível de uso e normalização de
 * armazenamento de arquivos na área master (B5).
 *
 * `GET /admin/armazenamento` → `{ usadoBytes, cotaBytes, percentual,
 * porTenant: [{ tenantId, nome, bytes, arquivos }] }`. O front só mostra:
 * o `percentual` vem do back e nunca é recalculado, e a ordem de `porTenant`
 * (maior uso primeiro) é a da resposta.
 *
 * Bytes em base decimal (1 GB = 10⁹), a mesma da cota.
 *
 * @typedef {{ tenantId: string, nome: string, bytes: number, arquivos: number }} UsoDoTenant
 * @typedef {{ usadoBytes: number | null, cotaBytes: number | null, percentual: number | null, porTenant: UsoDoTenant[] }} ResumoArmazenamento
 */

import { formatarBytes } from '../../../lib/bytes.js';

// A regra de % é comum com o uso de IA (B7): mora em `src/lib/uso-da-cota.js`.
export {
  larguraDaBarra,
  LIMITE_AVISO,
  LIMITE_CHEIO,
  nivelDoUso,
  textoDoPercentual,
} from '../../../lib/uso-da-cota.js';

// Bytes em base decimal: comum, em `src/lib/bytes.js`.
export { formatarBytes };

const VAZIO = '—';

const numero = (valor) => (typeof valor === 'number' && Number.isFinite(valor) ? valor : null);

const formatar = (valor, casas) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(valor);

/** "5,37 GB de 10 GB". @param {Pick<ResumoArmazenamento, 'usadoBytes' | 'cotaBytes'>} resumo */
export function textoDoUso(resumo) {
  return `${formatarBytes(resumo.usadoBytes)} de ${formatarBytes(resumo.cotaBytes)}`;
}

/** Quantidade de arquivos, "1.234". @param {unknown} arquivos */
export function textoDosArquivos(arquivos) {
  const valor = numero(arquivos);

  return valor === null ? VAZIO : formatar(valor, 0);
}

/**
 * Guarda de formato: a tela não quebra com resposta inesperada. Não
 * reordena nem recalcula nada.
 *
 * @param {unknown} resposta
 * @returns {ResumoArmazenamento}
 */
export function normalizarResumo(resposta) {
  const dados = resposta && typeof resposta === 'object' ? resposta : {};

  return {
    usadoBytes: numero(dados.usadoBytes),
    cotaBytes: numero(dados.cotaBytes),
    percentual: numero(dados.percentual),
    porTenant: Array.isArray(dados.porTenant)
      ? dados.porTenant.filter((item) => item && typeof item.tenantId === 'string')
      : [],
  };
}
