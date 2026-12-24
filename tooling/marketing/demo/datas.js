/** @file Datas relativas a hoje, no fuso da empresa (São Paulo), para a demonstração nunca envelhecer. */

export const MS_POR_MINUTO = 60_000;
export const MS_POR_HORA = 60 * MS_POR_MINUTO;
export const MS_POR_DIA = 24 * MS_POR_HORA;

const DESVIO = '-03:00';
const DOMINGO = 0;
const SABADO = 6;

/** `AAAA-MM-DD` do dia, contado de hoje. */
export function dia(dias = 0) {
  return new Date(Date.now() - 3 * MS_POR_HORA + dias * MS_POR_DIA).toISOString().slice(0, 10);
}

/** Instante de um dia contado de hoje, na hora local `HH:MM`. */
export const as = (dias, hora = '10:00') => new Date(`${dia(dias)}T${hora}:00${DESVIO}`);

export const haMinutos = (minutos) => new Date(Date.now() - minutos * MS_POR_MINUTO);

export const haHoras = (horas) => haMinutos(horas * 60);

const semana = (dias) => new Date(`${dia(dias)}T12:00:00Z`).getUTCDay();

/** Leva sábado e domingo para a segunda seguinte (ou a sexta anterior, com `passo` -1). */
export function util(dias, passo = 1) {
  let resultado = dias;

  while ([DOMINGO, SABADO].includes(semana(resultado))) {
    resultado += passo;
  }

  return resultado;
}

/** Quantos dias de hoje até a segunda-feira da semana corrente. */
export const segunda = () => -((semana(0) + SABADO) % 7);

/** Dias de hoje até o dia `diaDoMes` do mês que fica `meses` à frente (ou atrás). */
export function noMes(meses, diaDoMes) {
  const [ano, mes] = dia().split('-').map(Number);

  return Math.round((Date.UTC(ano, mes - 1 + meses, diaDoMes) - Date.parse(dia())) / MS_POR_DIA);
}
