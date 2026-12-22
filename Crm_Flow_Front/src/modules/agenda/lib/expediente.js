/**
 * @file Regras puras do editor de expediente semanal (S3-A01): agrupar os intervalos do back por
 * dia, validar (início antes do fim, sem sobreposição, no máximo de turnos), copiar um dia para
 * outros e converter de volta para o corpo do `PUT /agenda/recursos/:id/expediente`. As horas são
 * "HH:MM"; o fim de um turno pode ser "24:00", que o campo de hora mostra como "00:00".
 */
import { LIMITES_DO_CADASTRO } from '../constants.js';
import { TEXTOS_CADASTRO } from './cadastro-textos.js';

const T = TEXTOS_CADASTRO.expediente;

/** Dias na ordem da tela (segunda a domingo); `valor` é o `diaSemana` do back (0 = domingo). */
export const DIAS_DA_SEMANA = Object.freeze([
  { valor: 1, nome: 'Segunda-feira', curto: 'Seg' },
  { valor: 2, nome: 'Terça-feira', curto: 'Ter' },
  { valor: 3, nome: 'Quarta-feira', curto: 'Qua' },
  { valor: 4, nome: 'Quinta-feira', curto: 'Qui' },
  { valor: 5, nome: 'Sexta-feira', curto: 'Sex' },
  { valor: 6, nome: 'Sábado', curto: 'Sáb' },
  { valor: 0, nome: 'Domingo', curto: 'Dom' },
]);

export const DIAS_UTEIS = Object.freeze([1, 2, 3, 4, 5]);
export const TODOS_OS_DIAS = Object.freeze([0, 1, 2, 3, 4, 5, 6]);

const FORMATO_HORA = /^(\d{2}):(\d{2})$/u;
const MINUTOS_DO_DIA = 1440;
const MINUTOS_POR_HORA = 60;

/** "HH:MM" em minutos desde a meia-noite; `null` se a hora não existe ("24:00" vale 1440). */
export function minutosDaHora(hora) {
  const partes = FORMATO_HORA.exec(String(hora ?? '').trim());

  if (!partes) {
    return null;
  }

  const total = Number(partes[1]) * MINUTOS_POR_HORA + Number(partes[2]);

  return Number(partes[2]) >= MINUTOS_POR_HORA || total > MINUTOS_DO_DIA ? null : total;
}

/** O fim que o campo de hora mostra: "24:00" aparece como "00:00" (meia-noite). */
export const fimParaOCampo = (fim) => (fim === '24:00' ? '00:00' : fim);

/** O fim que vai para o back: "00:00" digitado no FIM de um turno é a meia-noite ("24:00"). */
export const fimDoCampo = (fim) => (fim === '00:00' ? '24:00' : fim);

/** @typedef {{ chave: string, inicio: string, fim: string }} Turno */
/** @typedef {Record<number, Turno[]>} ExpedientePorDia */

let contador = 0;

/** Chave estável do turno na lista (só para o React; não vai ao back). */
export const novaChaveDeTurno = () => `turno-${(contador += 1)}`;

/** Sete dias, todos fechados. */
export const expedienteVazio = () => Object.fromEntries(TODOS_OS_DIAS.map((dia) => [dia, []]));

/**
 * Agrupa os intervalos do back por dia da semana, em ordem de horário.
 *
 * @param {{ diaSemana: number, inicio: string, fim: string }[]} intervalos
 * @returns {ExpedientePorDia}
 */
export function agruparPorDia(intervalos) {
  const porDia = expedienteVazio();

  for (const item of intervalos ?? []) {
    porDia[item.diaSemana]?.push({
      chave: novaChaveDeTurno(),
      inicio: item.inicio,
      fim: fimParaOCampo(item.fim),
    });
  }

  for (const dia of TODOS_OS_DIAS) {
    porDia[dia].sort((a, b) => (minutosDaHora(a.inicio) ?? 0) - (minutosDaHora(b.inicio) ?? 0));
  }

  return porDia;
}

/**
 * O corpo do PUT: todos os turnos, por dia e horário.
 *
 * @param {ExpedientePorDia} porDia
 * @returns {{ intervalos: { diaSemana: number, inicio: string, fim: string }[] }}
 */
export function corpoDoExpediente(porDia) {
  const intervalos = [];

  for (const { valor } of DIAS_DA_SEMANA) {
    const turnos = [...(porDia[valor] ?? [])].sort(
      (a, b) => (minutosDaHora(a.inicio) ?? 0) - (minutosDaHora(b.inicio) ?? 0),
    );

    for (const turno of turnos) {
      intervalos.push({ diaSemana: valor, inicio: turno.inicio, fim: fimDoCampo(turno.fim) });
    }
  }

  return { intervalos };
}

/** O fim em minutos, com "00:00" lido como meia-noite. */
const fimEmMinutos = (fim) => minutosDaHora(fimDoCampo(fim));

/**
 * Valida o expediente inteiro. Devolve a mensagem por turno (`turnos[chave]`), a do dia
 * (`dias[dia]`, para a sobreposição e o excesso) e o total de turnos.
 *
 * @param {ExpedientePorDia} porDia
 * @returns {{ valido: boolean, turnos: Record<string, string>, dias: Record<number, string>,
 *   geral: string | null }}
 */
export function validarExpediente(porDia) {
  const turnos = {};
  const dias = {};
  let total = 0;

  for (const { valor } of DIAS_DA_SEMANA) {
    const lista = porDia[valor] ?? [];
    const validos = [];

    total += lista.length;

    for (const turno of lista) {
      const inicio = minutosDaHora(turno.inicio);
      const fim = fimEmMinutos(turno.fim);

      if (inicio === null || fim === null) {
        turnos[turno.chave] = T.erroHora;
      } else if (inicio >= MINUTOS_DO_DIA || fim <= inicio) {
        turnos[turno.chave] = T.erroFimAntesDoInicio;
      } else {
        validos.push({ chave: turno.chave, inicio, fim });
      }
    }

    validos.sort((a, b) => a.inicio - b.inicio);

    for (let indice = 1; indice < validos.length; indice += 1) {
      if (validos[indice].inicio < validos[indice - 1].fim) {
        turnos[validos[indice].chave] ??= T.erroSobreposicao;
        dias[valor] = T.erroSobreposicaoDoDia;
      }
    }
  }

  const geral =
    total > LIMITES_DO_CADASTRO.EXPEDIENTE_INTERVALOS_MAXIMO
      ? T.erroTurnosDemais(LIMITES_DO_CADASTRO.EXPEDIENTE_INTERVALOS_MAXIMO)
      : null;

  return {
    valido: Object.keys(turnos).length === 0 && Object.keys(dias).length === 0 && !geral,
    turnos,
    dias,
    geral,
  };
}

/**
 * Copia os turnos de um dia para outros dias (os turnos antigos desses dias são substituídos).
 *
 * @param {ExpedientePorDia} porDia
 * @param {number} origem
 * @param {readonly number[]} destinos
 * @returns {ExpedientePorDia}
 */
export function copiarDia(porDia, origem, destinos) {
  const copia = { ...porDia };

  for (const destino of destinos) {
    if (destino !== origem) {
      copia[destino] = (porDia[origem] ?? []).map((turno) => ({
        ...turno,
        chave: novaChaveDeTurno(),
      }));
    }
  }

  return copia;
}

/**
 * O próximo turno sugerido para um dia: logo depois do último (uma hora), ou o expediente comum.
 *
 * @param {Turno[]} turnos
 * @returns {Turno}
 */
export function proximoTurno(turnos) {
  const ultimo = turnos.at(-1);
  const fim = ultimo ? fimEmMinutos(ultimo.fim) : null;

  if (fim === null || fim >= MINUTOS_DO_DIA - MINUTOS_POR_HORA) {
    return { chave: novaChaveDeTurno(), inicio: '08:00', fim: '12:00' };
  }

  const dois = (n) => String(n).padStart(2, '0');
  const horaDe = (minutos) =>
    `${dois(Math.floor(minutos / MINUTOS_POR_HORA))}:${dois(minutos % MINUTOS_POR_HORA)}`;
  const inicio = Math.min(fim + MINUTOS_POR_HORA, MINUTOS_DO_DIA - MINUTOS_POR_HORA);

  return {
    chave: novaChaveDeTurno(),
    inicio: horaDe(inicio),
    fim: horaDe(Math.min(inicio + 4 * MINUTOS_POR_HORA, MINUTOS_DO_DIA - 1)),
  };
}

/**
 * "08:00 às 12:00 · 14:00 às 18:00" ou "Fechado". A pausa é o espaço entre dois turnos.
 *
 * @param {Turno[]} turnos
 */
export function resumoDoDia(turnos) {
  if (!turnos || turnos.length === 0) {
    return T.fechado;
  }

  return turnos
    .map((turno) => `${turno.inicio} às ${fimDoCampo(turno.fim) === '24:00' ? '24:00' : turno.fim}`)
    .join(' · ');
}

/**
 * As pausas do dia: o tempo livre entre um turno e o próximo ("12:00 às 14:00").
 *
 * @param {Turno[]} turnos
 * @returns {{ inicio: string, fim: string }[]}
 */
export function pausasDoDia(turnos) {
  const ordenados = [...(turnos ?? [])]
    .filter((turno) => minutosDaHora(turno.inicio) !== null && fimEmMinutos(turno.fim) !== null)
    .sort((a, b) => minutosDaHora(a.inicio) - minutosDaHora(b.inicio));
  const pausas = [];

  for (let indice = 1; indice < ordenados.length; indice += 1) {
    const anterior = ordenados[indice - 1];
    const atual = ordenados[indice];

    if (minutosDaHora(atual.inicio) > fimEmMinutos(anterior.fim)) {
      pausas.push({ inicio: fimDoCampo(anterior.fim), fim: atual.inicio });
    }
  }

  return pausas;
}

/** O que está no editor é diferente do que o back guardou? (ignora as chaves do React) */
export function expedienteMudou(porDia, salvo) {
  return (
    JSON.stringify(corpoDoExpediente(porDia).intervalos) !==
    JSON.stringify(corpoDoExpediente(salvo).intervalos)
  );
}

/** Quantos dias têm ao menos um turno. */
export const diasComExpediente = (porDia) =>
  TODOS_OS_DIAS.filter((dia) => (porDia[dia] ?? []).length > 0).length;
