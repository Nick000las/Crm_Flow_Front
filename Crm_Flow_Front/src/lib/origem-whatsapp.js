/**
 * @file Origem de quem chega pelo WhatsApp (S2-E05): formato do código do link `wa.me`, origens
 * usuais e o texto mostrado na pessoa e na oportunidade. Regra única do Atendimento e do CRM.
 */

/**
 * O código de origem vai no texto da primeira mensagem como `[origem:codigo]`. O back tira o
 * marcador do texto e grava o código na pessoa e na oportunidade. O formato espelha o do back
 * (minúsculas, números, `-` e `_`; até 40 caracteres, começa com letra ou número).
 */
export const FORMATO_DO_CODIGO_DE_ORIGEM = /^[a-z0-9][a-z0-9_-]{0,39}$/;

export const TAMANHO_MAXIMO_DO_CODIGO = 40;

/** Origem que o back grava para quem clicou num anúncio Click-to-WhatsApp. */
export const CODIGO_DO_ANUNCIO = 'anuncio';

/** Origens usuais, para escolher sem digitar. O dono ainda pode criar a sua. */
export const ORIGENS_USUAIS = Object.freeze([
  Object.freeze({ codigo: 'site-botao', rotulo: 'Botão do site' }),
  Object.freeze({ codigo: 'instagram-bio', rotulo: 'Bio do Instagram' }),
  Object.freeze({ codigo: 'qr-code', rotulo: 'QR Code' }),
  Object.freeze({ codigo: 'email', rotulo: 'E-mail' }),
  Object.freeze({ codigo: 'campanha', rotulo: 'Campanha' }),
  Object.freeze({ codigo: 'indicacao', rotulo: 'Indicação' }),
]);

/**
 * Texto digitado → código no formato aceito: sem acento, minúsculas, espaços viram `-`, o que não
 * cabe sai. Não valida: use `codigoDeOrigemValido` no resultado.
 *
 * @param {unknown} texto
 * @returns {string}
 */
export function normalizarCodigoDeOrigem(texto) {
  if (typeof texto !== 'string') {
    return '';
  }

  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[\s.]+/g, '-')
    .replace(/[^a-z0-9_-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^[-_]+/, '')
    .slice(0, TAMANHO_MAXIMO_DO_CODIGO);
}

/** @param {unknown} codigo */
export function codigoDeOrigemValido(codigo) {
  return typeof codigo === 'string' && FORMATO_DO_CODIGO_DE_ORIGEM.test(codigo);
}

/**
 * Como a origem aparece: "Anúncio", o nome da origem usual ou o próprio código.
 *
 * @param {unknown} codigo
 * @returns {string | null}
 */
export function rotuloDaOrigem(codigo) {
  if (typeof codigo !== 'string' || codigo.length === 0) {
    return null;
  }

  if (codigo === CODIGO_DO_ANUNCIO) {
    return 'Anúncio';
  }

  return ORIGENS_USUAIS.find((origem) => origem.codigo === codigo)?.rotulo ?? codigo;
}

/**
 * O texto da origem na pessoa e na oportunidade: "Anúncio: Oferta de verão" ou "Botão do site".
 * `detalhe` vem da Meta (não confiável): só entra como texto, o React escapa ao exibir.
 *
 * @param {unknown} codigo
 * @param {unknown} [detalhe]
 * @returns {string | null}
 */
export function textoDaOrigem(codigo, detalhe) {
  const rotulo = rotuloDaOrigem(codigo);

  if (!rotulo) {
    return null;
  }

  const apoio = typeof detalhe === 'string' ? detalhe.trim() : '';

  return apoio ? `${rotulo}: ${apoio}` : rotulo;
}
