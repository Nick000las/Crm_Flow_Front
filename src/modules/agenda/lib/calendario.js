/**
 * @file Datas da tela da agenda (S2-B03) em `AAAA-MM-DD`, o dia local do tenant que o back
 * entende. Sem fuso aqui: o instante de cada dia vem pronto de `GET /agenda/quadro`. A conta é
 * em UTC puro (meio-dia), então não sofre salto de horário de verão.
 */

const UM_DIA_MS = 86_400_000;
const FUSO_PADRAO = 'America/Sao_Paulo';
const FORMATO_DE_DATA = /^(\d{4})-(\d{2})-(\d{2})$/u;

export const VISOES = Object.freeze({ DIA: 'dia', SEMANA: 'semana' });

/** @param {string} data */
const emMsAoMeioDia = (data) => Date.parse(`${data}T12:00:00Z`);

/** @param {number} ms */
const comoData = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * `AAAA-MM-DD` existente no calendário (rejeita 2026-02-30).
 *
 * @param {unknown} valor
 * @returns {valor is string}
 */
export function dataValida(valor) {
  if (typeof valor !== 'string' || !FORMATO_DE_DATA.test(valor)) {
    return false;
  }

  return comoData(emMsAoMeioDia(valor)) === valor;
}

/**
 * O dia de hoje no fuso do tenant.
 *
 * @param {string} [fuso]
 * @param {Date} [agora]
 */
export function hojeNoFuso(fuso = FUSO_PADRAO, agora = new Date()) {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: fuso }).format(agora);
  } catch {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: FUSO_PADRAO }).format(agora);
  }
}

/**
 * @param {string} data
 * @param {number} dias  pode ser negativo
 */
export function somarDias(data, dias) {
  return comoData(emMsAoMeioDia(data) + dias * UM_DIA_MS);
}

/** Dia da semana de uma data (0 = domingo). @param {string} data */
export const diaDaSemana = (data) => new Date(emMsAoMeioDia(data)).getUTCDay();

/**
 * A segunda-feira da semana da data (a semana da agenda vai de segunda a domingo).
 *
 * @param {string} data
 */
export function inicioDaSemana(data) {
  const dia = diaDaSemana(data);

  return somarDias(data, dia === 0 ? -6 : 1 - dia);
}

/**
 * O pedido ao quadro para a visão: o dia, ou a semana inteira que o contém.
 *
 * @param {'dia' | 'semana'} visao
 * @param {string} data
 * @returns {{ data: string, dias: number }}
 */
export function janelaDaVisao(visao, data) {
  return visao === VISOES.SEMANA ? { data: inicioDaSemana(data), dias: 7 } : { data, dias: 1 };
}

/**
 * Anterior ou próximo período: um dia ou uma semana.
 *
 * @param {'dia' | 'semana'} visao
 * @param {string} data
 * @param {1 | -1} sentido
 */
export function deslocarPeriodo(visao, data, sentido) {
  return somarDias(data, sentido * (visao === VISOES.SEMANA ? 7 : 1));
}

/**
 * "ter, 10/03" de uma data.
 *
 * @param {string} data
 */
export function rotuloCurtoDoDia(data) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
    .format(new Date(emMsAoMeioDia(data)))
    .replaceAll('.', '');
}

/** "segunda-feira, 21 de dezembro" (o ano já está no título do período). @param {string} data */
export function rotuloDoDiaSemAno(data) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(emMsAoMeioDia(data)));
}

/**
 * "terça-feira, 10 de março de 2026".
 *
 * @param {string} data
 */
export function rotuloLongoDoDia(data) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(emMsAoMeioDia(data)));
}

/**
 * O título do período mostrado: o dia por extenso ou "09/03 a 15/03/2026".
 *
 * @param {'dia' | 'semana'} visao
 * @param {string} data
 */
export function rotuloDoPeriodo(visao, data) {
  if (visao !== VISOES.SEMANA) {
    return rotuloLongoDoDia(data);
  }

  const inicio = inicioDaSemana(data);
  const fim = somarDias(inicio, 6);
  const curto = (valor) => valor.split('-').reverse().slice(0, 2).join('/');

  return `${curto(inicio)} a ${curto(fim)}/${fim.slice(0, 4)}`;
}

/**
 * "HH:MM" em minutos desde a meia-noite ("24:00" = 1440).
 *
 * @param {string} hora
 */
export function minutosDaHora(hora) {
  const [horas, minutos] = hora.split(':').map(Number);

  return horas * 60 + minutos;
}

/**
 * Minutos desde a meia-noite em "HH:MM".
 *
 * @param {number} minutos
 */
export function horaDosMinutos(minutos) {
  const dois = (valor) => String(valor).padStart(2, '0');

  return `${dois(Math.floor(minutos / 60))}:${dois(minutos % 60)}`;
}
