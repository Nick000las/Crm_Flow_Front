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
 * @typedef {'normal' | 'aviso' | 'cheio'} NivelDoUso
 */

export const LIMITE_AVISO = 80;
export const LIMITE_CHEIO = 100;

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

/**
 * Aviso a partir de 80%, alerta a partir de 100%. Sem número, `normal`:
 * nunca inventa um alerta.
 *
 * @param {unknown} percentual
 * @returns {NivelDoUso}
 */
export function nivelDoUso(percentual) {
  const valor = numero(percentual);

  if (valor === null || valor < LIMITE_AVISO) {
    return 'normal';
  }

  return valor >= LIMITE_CHEIO ? 'cheio' : 'aviso';
}

/** Largura da barra, de 0 a 100 (a cota pode estourar). @param {unknown} percentual */
export function larguraDaBarra(percentual) {
  const valor = numero(percentual);

  return valor === null ? 0 : Math.min(Math.max(valor, 0), 100);
}

/** "53,69%", como vem. @param {unknown} percentual */
export function textoDoPercentual(percentual) {
  const valor = numero(percentual);

  return valor === null ? VAZIO : `${formatar(valor, 2)}%`;
}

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
