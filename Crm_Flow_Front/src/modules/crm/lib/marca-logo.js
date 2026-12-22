/**
 * @file Regras de Configurações › Marca do orçamento (logo do PDF, VEN-05). O back valida de
 * novo (tipo por assinatura, base64 canônico, 200 KB); aqui só se dá retorno rápido e a mensagem
 * certa para cada motivo.
 */

export const TAMANHO_MAXIMO_LOGO_BYTES = 200 * 1024;
export const TIPOS_LOGO = Object.freeze(['image/png', 'image/jpeg']);

export const MENSAGENS_LOGO = Object.freeze({
  TIPO: 'Envie uma imagem PNG ou JPEG. SVG e outros formatos não são aceitos.',
  TAMANHO: 'A logo passa de 200 KB. Envie uma imagem menor.',
  FORMATO: 'Não foi possível usar esta imagem. Tente outro arquivo PNG ou JPEG.',
  GENERICA: 'Não foi possível salvar a logo. Tente de novo.',
});

/** Motivo (`details.motivo` do back) → mensagem da tela. */
const MENSAGEM_POR_MOTIVO = Object.freeze({
  tipo_invalido: MENSAGENS_LOGO.TIPO,
  tamanho_excedido: MENSAGENS_LOGO.TAMANHO,
  formato_invalido: MENSAGENS_LOGO.FORMATO,
});

/**
 * Confere o arquivo escolhido antes de enviar. Devolve a mensagem, ou null se passa.
 *
 * @param {{ type?: string, size?: number } | null | undefined} arquivo
 * @returns {string | null}
 */
export function validarArquivoDaLogo(arquivo) {
  if (!arquivo) {
    return MENSAGENS_LOGO.TIPO;
  }

  if (!TIPOS_LOGO.includes(arquivo.type ?? '')) {
    return MENSAGENS_LOGO.TIPO;
  }

  if ((arquivo.size ?? 0) > TAMANHO_MAXIMO_LOGO_BYTES) {
    return MENSAGENS_LOGO.TAMANHO;
  }

  return null;
}

/**
 * Mensagem para um erro de API: pelo motivo do back quando houver, senão a genérica.
 *
 * @param {unknown} erro  erro já normalizado pelo cliente da API
 * @returns {string}
 */
export function mensagemDeErroDaLogo(erro) {
  const motivo = /** @type {{ details?: { motivo?: string } } | undefined} */ (erro)?.details
    ?.motivo;

  return (motivo && MENSAGEM_POR_MOTIVO[motivo]) || MENSAGENS_LOGO.GENERICA;
}
