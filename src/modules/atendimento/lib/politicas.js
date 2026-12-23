/**
 * @file Regras puras das políticas do bot (S2-AJ05): fechamento de turno e regra geográfica. Valida
 * a cidade antes do envio (o back valida de novo, pelo mesmo esquema), monta o corpo do PUT e mostra
 * a prévia das linhas que o bot recebe. A prévia espelha `bot/politicas/prompt.js` do back para o
 * que ainda não foi salvo; depois de salvar, a tela mostra a prévia que o próprio back devolveu.
 */
import { TEXTOS_POLITICAS as T } from './politicas-textos.js';

/** Mesmos limites do back (`bot/politicas/constants.js`). */
export const LIMITES_DAS_POLITICAS = Object.freeze({
  cidades: 50,
  caracteresMin: 2,
  caracteresMax: 60,
  palavrasMaximas: 4,
});

/** Só letras (com acento), espaço, ponto, apóstrofo e hífen; começa e termina em letra. */
const PADRAO_DE_CIDADE = /^\p{L}[\p{L} .'-]*\p{L}$/u;

/** Política vazia, a mesma forma do GET e do PUT. */
export const POLITICAS_VAZIAS = Object.freeze({
  fechamento: Object.freeze({ conduzirProximoPasso: false }),
  geografia: Object.freeze({ ligada: false, convitePresencial: false, cidades: Object.freeze([]) }),
});

/** Espaços repetidos e quebras viram um espaço só (como no back). */
export function normalizarCidade(texto) {
  return String(texto ?? '')
    .trim()
    .replace(/\s+/gu, ' ');
}

/** Mesma chave do back: sem caixa, sem acento e sem espaço repetido. */
export function chaveDaCidade(texto) {
  return normalizarCidade(texto).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Mensagem de erro da cidade nova, ou `null`. Só retorno antes do envio; quem decide é a API.
 *
 * @param {string} texto
 * @param {string[]} lista  as cidades já na lista
 * @param {typeof LIMITES_DAS_POLITICAS} limites
 * @returns {string | null}
 */
export function validarCidade(texto, lista, limites = LIMITES_DAS_POLITICAS) {
  const cidade = normalizarCidade(texto);

  if (cidade.length < limites.caracteresMin || cidade.length > limites.caracteresMax) {
    return T.erroTamanho(limites.caracteresMin, limites.caracteresMax);
  }

  if (!PADRAO_DE_CIDADE.test(cidade)) {
    return T.erroCaracteres;
  }

  if (cidade.split(' ').length > limites.palavrasMaximas) {
    return T.erroPalavras(limites.palavrasMaximas);
  }

  const chave = chaveDaCidade(cidade);

  if (lista.some((item) => chaveDaCidade(item) === chave)) {
    return T.erroRepetida(cidade);
  }

  return lista.length >= limites.cidades ? T.erroLimite(limites.cidades) : null;
}

/**
 * O corpo do PUT: só as chaves do contrato, com as cidades já limpas.
 *
 * @param {{ fechamento: { conduzirProximoPasso: boolean }, geografia: { ligada: boolean, convitePresencial: boolean, cidades: string[] } }} valor
 */
export function corpoDasPoliticas(valor) {
  return {
    fechamento: { conduzirProximoPasso: valor.fechamento.conduzirProximoPasso === true },
    geografia: {
      ligada: valor.geografia.ligada === true,
      convitePresencial: valor.geografia.convitePresencial === true,
      cidades: valor.geografia.cidades.map(normalizarCidade),
    },
  };
}

/**
 * Se duas políticas são iguais (para saber se há alteração não salva).
 *
 * @param {object} a
 * @param {object} b
 */
export function mesmasPoliticas(a, b) {
  const x = corpoDasPoliticas(a);
  const y = corpoDasPoliticas(b);

  return JSON.stringify(x) === JSON.stringify(y);
}

/**
 * A prévia: as linhas que o bot recebe, na ordem do back (cabeçalho, fechamento, geografia). Vazia
 * se nada está ligado (o prompt fica como antes).
 *
 * @param {{ fechamento: { conduzirProximoPasso: boolean }, geografia: { ligada: boolean, convitePresencial: boolean, cidades: string[] } }} valor
 * @returns {string[]}
 */
export function previaDasPoliticas(valor) {
  const linhas = [];

  if (valor.fechamento.conduzirProximoPasso === true) {
    linhas.push(T.linhaDeFechamento);
  }

  const { ligada, convitePresencial, cidades } = valor.geografia;

  if (ligada === true && cidades.length > 0) {
    linhas.push(T.linhaDaGeografia(cidades, convitePresencial === true));
  }

  return linhas.length === 0 ? [] : [T.cabecalhoDaPrevia, ...linhas];
}

/**
 * Erro do 400 no campo de política (`valor.*`), a primeira mensagem que o back mandou.
 *
 * @param {{ fields?: Record<string, string[]> } | null | undefined} erro
 * @returns {string | null}
 */
export function erroDasPoliticas(erro) {
  const campo = Object.entries(erro?.fields ?? {}).find(([nome]) => nome.startsWith('valor.'));

  return campo?.[1]?.[0] ?? null;
}
