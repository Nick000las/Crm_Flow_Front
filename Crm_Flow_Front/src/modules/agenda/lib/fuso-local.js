/**
 * @file Conversão entre data e hora locais do tenant (`AAAA-MM-DD` e `HH:MM`) e o instante ISO que
 * o back pede nos bloqueios. Pura (só `Intl`), sem depender do fuso do navegador.
 */

const FUSO_PADRAO = 'America/Sao_Paulo';
const MS_POR_MINUTO = 60_000;

/** @param {string | undefined} fuso */
function fusoValido(fuso) {
  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: fuso });

    return fuso ?? FUSO_PADRAO;
  } catch {
    return FUSO_PADRAO;
  }
}

/**
 * Os campos de calendário que o relógio do fuso marca num instante.
 *
 * @param {number} instanteMs
 * @param {string} fuso
 */
function camposNoFuso(instanteMs, fuso) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: fuso,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(instanteMs));
  const valor = (tipo) => Number(partes.find((parte) => parte.type === tipo)?.value);

  return {
    ano: valor('year'),
    mes: valor('month'),
    dia: valor('day'),
    hora: valor('hour'),
    minuto: valor('minute'),
    segundo: valor('second'),
  };
}

/** Quanto o relógio do fuso está à frente do UTC naquele instante (ms). */
function deslocamentoDoFuso(instanteMs, fuso) {
  const c = camposNoFuso(instanteMs, fuso);
  const comoUtc = Date.UTC(c.ano, c.mes - 1, c.dia, c.hora, c.minuto, c.segundo);

  return comoUtc - Math.floor(instanteMs / 1000) * 1000;
}

const FORMATO_DATA = /^(\d{4})-(\d{2})-(\d{2})$/u;
const FORMATO_HORA = /^(\d{2}):(\d{2})$/u;

/**
 * O instante (ISO, UTC) em que o relógio do fuso marca `data` e `hora`. Em horário que não existe
 * (salto do horário de verão) vale o instante logo depois do salto; em horário repetido, o primeiro.
 *
 * @param {string} data  `AAAA-MM-DD`
 * @param {string} hora  `HH:MM`
 * @param {string} [fuso]
 * @returns {string | null}  `null` se a data ou a hora não existem
 */
export function instanteLocal(data, hora, fuso) {
  const d = FORMATO_DATA.exec(data ?? '');
  const h = FORMATO_HORA.exec(hora ?? '');

  if (!d || !h) {
    return null;
  }

  const [ano, mes, dia] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [horas, minutos] = [Number(h[1]), Number(h[2])];
  const naParede = Date.UTC(ano, mes - 1, dia, horas, minutos);
  const conferida = new Date(naParede);

  if (
    horas > 23 ||
    minutos > 59 ||
    conferida.getUTCFullYear() !== ano ||
    conferida.getUTCMonth() !== mes - 1 ||
    conferida.getUTCDate() !== dia
  ) {
    return null;
  }

  const timeZone = fusoValido(fuso);
  const primeiro = naParede - deslocamentoDoFuso(naParede, timeZone);
  const segundo = naParede - deslocamentoDoFuso(primeiro, timeZone);

  return new Date(Math.min(primeiro, segundo)).toISOString();
}

/**
 * A data e a hora que o relógio do fuso marca num instante.
 *
 * @param {string} instante  ISO 8601
 * @param {string} [fuso]
 * @returns {{ data: string, hora: string }}
 */
export function partesLocais(instante, fuso) {
  const c = camposNoFuso(Date.parse(instante), fusoValido(fuso));
  const dois = (n) => String(n).padStart(2, '0');

  return {
    data: `${String(c.ano).padStart(4, '0')}-${dois(c.mes)}-${dois(c.dia)}`,
    hora: `${dois(c.hora)}:${dois(c.minuto)}`,
  };
}

/** Quantos minutos separam dois instantes ISO. */
export const minutosEntre = (inicio, fim) =>
  Math.round((Date.parse(fim) - Date.parse(inicio)) / MS_POR_MINUTO);
