/**
 * @file Regras puras da área "Páginas do site" da Base de conhecimento (S2-C02): validação do
 * endereço digitado, estado de cada página, aviso depois da importação e leitura dos erros do
 * back. Sem React e sem rede.
 */
import { ApiError } from '../../../services/api-error.js';
import { TEXTOS_PAGINAS as T } from './paginas-importadas-textos.js';

/** Limites do back (S2-C02), usados até a lista chegar (ela traz os valores vigentes). */
const LIMITES_PADRAO = Object.freeze({ paginasImportadas: 50, importacoesPorHora: 10 });
const URL_MAXIMA = 2048;
const ORIGEM_URL = 'url';
const ESTADOS_EM_ANDAMENTO = new Set(['enviado', 'processando']);

/** Intervalo de nova leitura enquanto alguma página está sendo processada. */
export const INTERVALO_DO_PROCESSAMENTO_MS = 4000;

/** @param {unknown} dados  resposta de `GET /atendimento/conhecimento/documentos` */
export function lerDocumentos(dados) {
  const lista = Array.isArray(dados?.itens) ? dados.itens : [];

  return {
    itens: lista,
    limites: { ...LIMITES_PADRAO, ...(dados?.limites ?? {}) },
  };
}

/**
 * Só as páginas importadas por URL, da importação mais recente para a mais antiga.
 *
 * @param {{ origem?: string, importadoEm?: string | null }[]} documentos
 */
export function paginasImportadas(documentos) {
  return documentos
    .filter((documento) => documento.origem === ORIGEM_URL)
    .toSorted((a, b) => String(b.importadoEm ?? '').localeCompare(String(a.importadoEm ?? '')));
}

/** @param {{ estado?: string }[]} paginas */
export const algumaEmProcessamento = (paginas) =>
  paginas.some((pagina) => ESTADOS_EM_ANDAMENTO.has(String(pagina.estado)));

/**
 * Estado de uma página para a tela: rótulo, cor do selo e o que fazer a seguir.
 *
 * @param {{ estado: string, motivoErro?: string | null, totalTrechos?: number }} pagina
 * @returns {{ chave: 'lendo' | 'pronta' | 'erro', rotulo: string,
 *   variante: 'info' | 'success' | 'destructive', ajuda: string }}
 */
export function estadoDaPagina(pagina) {
  if (ESTADOS_EM_ANDAMENTO.has(pagina.estado)) {
    return {
      chave: 'lendo',
      rotulo: T.estado.lendo,
      variante: 'info',
      ajuda: T.estadoAjuda.lendo,
    };
  }

  if (pagina.estado === 'pronto') {
    return {
      chave: 'pronta',
      rotulo: T.estado.pronta,
      variante: 'success',
      ajuda: T.estadoAjuda.pronta,
    };
  }

  return {
    chave: 'erro',
    rotulo: T.estado.erro,
    variante: 'destructive',
    ajuda: T.erroDeProcessamento[pagina.motivoErro ?? ''] ?? T.erroDeProcessamento.padrao,
  };
}

/**
 * Confere o endereço digitado antes de enviar (o back confere tudo de novo, inclusive rede
 * privada). Sem esquema, vale `https://`.
 *
 * @param {string} texto
 * @returns {{ ok: true, url: string } | { ok: false, erro: string }}
 */
export function validarEndereco(texto) {
  const digitado = String(texto ?? '').trim();

  if (digitado.length === 0) {
    return { ok: false, erro: T.erroVazio };
  }

  if (digitado.length > URL_MAXIMA) {
    return { ok: false, erro: T.erroTamanho(URL_MAXIMA) };
  }

  if (/\s/u.test(digitado)) {
    return { ok: false, erro: T.erroInvalido };
  }

  const temEsquema =
    /^[a-z][a-z0-9+.-]*:/iu.test(digitado) && !/^[^/:?#]+:\d+(?:[/?#]|$)/u.test(digitado);
  let url;

  try {
    url = new URL(temEsquema ? digitado : `https://${digitado}`);
  } catch {
    return { ok: false, erro: T.erroInvalido };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, erro: T.erroProtocolo };
  }

  if (url.username || url.password) {
    return { ok: false, erro: T.erroCredenciais };
  }

  if (url.port) {
    return { ok: false, erro: T.erroPorta };
  }

  if (!url.hostname.includes('.') && !/^\[/u.test(url.hostname)) {
    return { ok: false, erro: T.erroInvalido };
  }

  return { ok: true, url: digitado };
}

/** Quantas páginas importadas contam para o limite. @param {object[]} paginas */
export const quantidadeDePaginas = (paginas) => paginas.length;

/**
 * Aviso depois de importar ou reimportar.
 *
 * @param {{ criado?: boolean, mudou?: boolean, truncado?: boolean }} resultado
 */
export function avisoDaImportacao(resultado) {
  let texto = T.importadaOk;

  if (!resultado.criado) {
    texto = resultado.mudou ? T.reimportadaOk : T.semMudanca;
  }

  return resultado.truncado ? `${texto}${T.cortada}` : texto;
}

const MOTIVOS_DE_LIMITE = new Set([
  'limite_de_paginas',
  'limite_de_documentos',
  'limite_por_hora',
  'importacao_em_andamento',
]);
const MOTIVOS_DE_ENDERECO = new Set([
  'url_invalida',
  'protocolo_nao_aceito',
  'credenciais_na_url',
  'porta_nao_aceita',
  'endereco_privado',
  'dns_falhou',
  'redirecionamento_invalido',
  'redirecionamentos_demais',
]);

/**
 * Erro do back (400, 409, 429 ou 503) como título e texto. O back já manda a mensagem em português
 * e diz o que fazer; a tela só escolhe o título pelo motivo.
 *
 * @param {unknown} error
 * @returns {{ titulo: string, texto: string, motivo: string | null } | null}
 */
export function erroDaImportacao(error) {
  if (!error) {
    return null;
  }

  const motivo =
    error instanceof ApiError && typeof error.details?.motivo === 'string'
      ? error.details.motivo
      : null;
  const texto = error instanceof Error && error.message ? error.message : T.tituloDoErro.padrao;
  let titulo = T.tituloDoErro.pagina;

  if (motivo && MOTIVOS_DE_LIMITE.has(motivo)) {
    titulo = T.tituloDoErro.limite;
  } else if (motivo && MOTIVOS_DE_ENDERECO.has(motivo)) {
    titulo = T.tituloDoErro.endereco;
  } else if (!motivo) {
    titulo = T.tituloDoErro.padrao;
  }

  return { titulo, texto, motivo };
}

/** `15/12/2026 14:30` (sem segundos); vazio se a data não for válida. @param {string | null | undefined} iso */
export function formatarDataDaImportacao(iso) {
  const data = new Date(iso ?? '');

  if (Number.isNaN(data.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(data);
}
