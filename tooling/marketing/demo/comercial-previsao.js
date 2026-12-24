/**
 * @file O acerto da previsão: a foto do funil na primeira segunda-feira de cada mês fechado. O job
 * semanal do produto só tira a de hoje, então as antigas entram por SQL, calculadas a partir do que
 * de fato foi ganho em cada mês.
 */
import { consultar, executar, sql } from './banco.js';
import { as, dia, MS_POR_DIA, noMes } from './datas.js';

/** Quanto cada mês realizou do que previa, do mais antigo (há 5 meses) ao último fechado. */
const ACERTOS = [0.71, 1.18, 0.84, 1.09, 0.96];
/** Uns preveem demais, outros de menos: o desvio de cada um em volta do total do mês. */
const DESVIOS = [1.12, 0.94, 0.9];
const CENTAVOS = 100;
const MELHOR_CASO = 1.35;
const TICKET_MEDIO = 26_000;

/** Dias de hoje até a primeira segunda-feira do mês que fica `meses` à frente (ou atrás). */
function primeiraSegunda(meses) {
  const primeiro = noMes(meses, 1);
  const semana = new Date(`${dia(primeiro)}T12:00:00Z`).getUTCDay();

  return primeiro + ((8 - semana) % 7);
}

const ganhos = ({ tenantId, funis }, de, ate) =>
  consultar(sql`SELECT owner_id AS dono, sum(amount)::float AS soma, count(*)::int AS quantos
    FROM modulo_crm.crm_deal
    WHERE tenant_id = ${tenantId} AND pipeline_id = ${funis.vendas.id} AND deleted_at IS NULL
      AND won_at >= ${de} AND won_at < ${ate}
    GROUP BY owner_id ORDER BY owner_id`);

const reais = (centavos) => (centavos / CENTAVOS).toFixed(2);

const numeros = ({ realizado, ponderado, ganhas }) => ({
  realized: reais(realizado),
  weighted: reais(ponderado),
  best_case: reais(Math.round(ponderado * MELHOR_CASO)),
  won_count: ganhas,
  open_count: Math.max(1, Math.round(ponderado / CENTAVOS / TICKET_MEDIO)),
});

/** A foto de um mês: o previsto total é o ganho do mês dividido pelo acerto pedido. */
function fotoDoMes(contexto, meses, acerto, giro) {
  const segunda = primeiraSegunda(meses);
  const momento = as(segunda, '06:00');
  const doMes = ganhos(contexto, as(noMes(meses, 1), '00:00'), as(noMes(meses + 1, 1), '00:00'));
  const antes = new Map(
    ganhos(contexto, as(noMes(meses, 1), '00:00'), momento).map((linha) => [linha.dono, linha]),
  );
  const total = doMes.reduce((soma, linha) => soma + linha.soma, 0) * CENTAVOS;
  const pesos = doMes.map(({ soma }, i) => soma * DESVIOS[(i + giro) % DESVIOS.length]);
  const somaDosPesos = pesos.reduce((soma, peso) => soma + peso, 0);
  const linhas = doMes.map(({ dono }, i) => {
    const realizado = Math.round((antes.get(dono)?.soma ?? 0) * CENTAVOS);
    const previsto = Math.round(((total / acerto) * pesos[i]) / somaDosPesos);

    return {
      ...{ dono, realizado, ganhas: antes.get(dono)?.quantos ?? 0 },
      ponderado: Math.max(0, previsto - realizado),
    };
  });
  const soma = (campo) => linhas.reduce((parcial, linha) => parcial + linha[campo], 0);

  return {
    semana: dia(segunda),
    mes: dia(noMes(meses, 1)),
    tirada: momento,
    ...numeros({
      realizado: soma('realizado'),
      ponderado: soma('ponderado'),
      ganhas: soma('ganhas'),
    }),
    porDono: Object.fromEntries(linhas.map((linha) => [linha.dono, numeros(linha)])),
  };
}

/** Rode por último: depende de todos os negócios ganhos já estarem no passado certo. */
export function semearFotosDaPrevisao(contexto) {
  executar(
    ACERTOS.map((acerto, indice) => {
      const foto = fotoDoMes(contexto, indice - ACERTOS.length, acerto, indice);

      return sql`INSERT INTO modulo_crm.crm_forecast_snapshot (tenant_id, week_start, month,
          realized, weighted, best_case, won_count, open_count, by_owner, taken_at)
        VALUES (${contexto.tenantId}, ${foto.semana}, ${foto.mes}, ${foto.realized},
          ${foto.weighted}, ${foto.best_case}, ${foto.won_count}, ${foto.open_count},
          ${foto.porDono}, ${new Date(foto.tirada.getTime() + MS_POR_DIA / 1440)})`;
    }),
  );
}
