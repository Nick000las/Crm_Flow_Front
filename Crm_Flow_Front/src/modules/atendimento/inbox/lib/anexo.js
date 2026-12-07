/**
 * @file Regras puras do anexo de mídia (S1-E04-front): validação de tipo e tamanho com os limites
 * do back, tamanho legível, arquivo vindo da área de transferência e a mensagem de mídia.
 */
import {
  LEGENDA_MAXIMA,
  MIDIAS_DO_ANEXO,
  MIMES_DO_ANEXO,
  TAMANHO_MAXIMO_DO_ANEXO,
} from '../anexo-constants.js';
import { TEXTOS_INBOX as T } from './inbox-textos.js';

const MB = 1024 * 1024;

/** `audio/ogg; codecs=opus` vira `audio/ogg`. */
export const normalizarMime = (mime) =>
  String(mime ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();

/**
 * "2,4 MB", "830 KB", "512 B".
 *
 * @param {number} bytes
 */
export function formatarTamanho(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '';
  }

  if (bytes >= MB) {
    return `${(bytes / MB).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
  }

  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024).toLocaleString('pt-BR')} KB`;
  }

  return `${bytes} B`;
}

/**
 * Valida o arquivo com as regras do back (MIME da lista do canal; de 1 byte ao teto do tipo).
 *
 * @param {{ type?: string, size: number }} arquivo
 * @returns {{ ok: true, midia: string, mime: string } | { ok: false, motivo: string }}
 */
export function validarAnexo(arquivo) {
  const mime = normalizarMime(arquivo?.type);
  const midia = Object.values(MIDIAS_DO_ANEXO).find((tipo) => MIMES_DO_ANEXO[tipo].includes(mime));

  if (!midia) {
    return { ok: false, motivo: T.anexo.tipoNaoAceito };
  }

  if (!(arquivo.size > 0)) {
    return { ok: false, motivo: T.anexo.arquivoVazio };
  }

  const maximo = TAMANHO_MAXIMO_DO_ANEXO[midia];

  if (arquivo.size > maximo) {
    return { ok: false, motivo: T.anexo.grandeDemais(T.tipos[midia], formatarTamanho(maximo)) };
  }

  return { ok: true, midia, mime };
}

/** Só áudio fica sem legenda. */
export const aceitaLegenda = (midia) => midia !== MIDIAS_DO_ANEXO.AUDIO;

/** @param {string} legenda */
export const legendaLonga = (legenda) => legenda.length > LEGENDA_MAXIMA;

/**
 * Arquivos de uma lista (`FileList` do seletor, `dataTransfer.files` ou `clipboardData.files`).
 *
 * @param {ArrayLike<File> | null | undefined} lista
 * @returns {File[]}
 */
export const arquivosDaLista = (lista) => (lista ? Array.from(lista) : []);

/**
 * O corpo do `POST .../mensagens` de mídia (C9). `nomeDoArquivo` só vale para documento; legenda
 * vazia e áudio ficam sem legenda.
 *
 * @param {{ arquivoId: string, midia: string }} arquivo  o que o upload devolveu
 * @param {{ legenda?: string, nome?: string }} [extras]
 */
export function mensagemDeMidia({ arquivoId, midia }, { legenda = '', nome = '' } = {}) {
  const texto = legenda.trim();
  const corpo = { tipo: 'midia', midia, arquivoId };

  if (texto && aceitaLegenda(midia)) {
    corpo.legenda = texto;
  }

  if (nome && midia === MIDIAS_DO_ANEXO.DOCUMENTO) {
    corpo.nomeDoArquivo = nome;
  }

  return corpo;
}

/**
 * Quanto falta para renovar a URL da mídia (com margem), nunca menos que `minimo`.
 *
 * @param {string | null | undefined} expiraEm
 * @param {{ agora?: number, margem: number, minimo: number }} opcoes
 */
export function esperaParaRenovar(expiraEm, { agora = Date.now(), margem, minimo }) {
  const fim = Date.parse(expiraEm ?? '');

  if (Number.isNaN(fim)) {
    return false;
  }

  return Math.max(fim - agora - margem, minimo);
}
