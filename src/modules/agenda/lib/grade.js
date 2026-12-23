/**
 * @file Posição, colisão e navegação dos blocos da grade da agenda (S2-B03). Tudo em minutos
 * desde a meia-noite do dia local do tenant: o back devolve o instante em que cada dia começa e
 * termina, e a diferença até o instante da reserva dá o minuto, sem conta de fuso no front.
 * Só mostra: quem decide se um horário vale é o C14 (409 vira mensagem na tela).
 */
import { ESTADOS_DA_RESERVA } from '../constants.js';
import { minutosDaHora } from './calendario.js';

export const PASSO_DA_GRADE = 15;

const MINUTOS_POR_HORA = 60;
const MINUTOS_POR_DIA = 1440;
const MS_POR_MINUTO = 60_000;
/** Faixa mostrada quando não há expediente nem reserva (7 h às 19 h). */
const FAIXA_PADRAO = Object.freeze({ inicio: 7 * MINUTOS_POR_HORA, fim: 19 * MINUTOS_POR_HORA });
/** Altura mínima de um bloco, para a reserva curta continuar clicável. */
const DURACAO_MINIMA_VISUAL = 20;

/**
 * @typedef {{ data: string, diaSemana: number, inicio: string, fim: string }} DiaDoQuadro
 * @typedef {{ inicio: number, fim: number }} Faixa  minutos desde a meia-noite
 * @typedef {{ id: string, recursoId: string, inicio: string, fim: string, estado: string }} ReservaDaGrade
 */

/** Reserva que ocupa o horário (as canceladas só aparecem esmaecidas). @param {{ estado: string }} reserva */
export const reservaAtiva = (reserva) => reserva.estado !== ESTADOS_DA_RESERVA.CANCELADA;

/**
 * Os minutos de um instante dentro do dia, que podem sair de 0..1440 quando a reserva começa
 * antes ou termina depois dele.
 *
 * @param {string} instante  ISO 8601
 * @param {DiaDoQuadro} dia
 */
export function minutosNoDia(instante, dia) {
  return Math.round((Date.parse(instante) - Date.parse(dia.inicio)) / MS_POR_MINUTO);
}

/**
 * O instante ISO de um minuto do dia.
 *
 * @param {DiaDoQuadro} dia
 * @param {number} minutos
 */
export function instanteDoMinuto(dia, minutos) {
  return new Date(Date.parse(dia.inicio) + minutos * MS_POR_MINUTO).toISOString();
}

/**
 * A reserva toca o dia? (cancelada ou não)
 *
 * @param {{ inicio: string, fim: string }} reserva
 * @param {DiaDoQuadro} dia
 */
export const reservaNoDia = (reserva, dia) =>
  Date.parse(reserva.inicio) < Date.parse(dia.fim) &&
  Date.parse(reserva.fim) > Date.parse(dia.inicio);

/**
 * O expediente do recurso naquele dia, em minutos, já sem sobreposição e em ordem.
 *
 * @param {{ expediente?: { diaSemana: number, inicio: string, fim: string }[] }} recurso
 * @param {DiaDoQuadro} dia
 * @returns {Faixa[]}
 */
export function expedienteDoDia(recurso, dia) {
  return (recurso.expediente ?? [])
    .filter((intervalo) => intervalo.diaSemana === dia.diaSemana)
    .map((intervalo) => ({
      inicio: minutosDaHora(intervalo.inicio),
      fim: minutosDaHora(intervalo.fim),
    }))
    .sort((a, b) => a.inicio - b.inicio);
}

/**
 * Os bloqueios do recurso que tocam o dia, recortados ao dia, em minutos.
 *
 * @param {{ bloqueios?: { id: string, tipo: string, motivo: string | null, escopo: string,
 *   inicio: string, fim: string }[] }} recurso
 * @param {DiaDoQuadro} dia
 */
export function bloqueiosDoDia(recurso, dia) {
  const duracaoDoDia = minutosNoDia(dia.fim, dia);

  return (recurso.bloqueios ?? [])
    .filter((bloqueio) => reservaNoDia(bloqueio, dia))
    .map((bloqueio) => ({
      ...bloqueio,
      inicioMin: Math.max(0, minutosNoDia(bloqueio.inicio, dia)),
      fimMin: Math.min(duracaoDoDia, minutosNoDia(bloqueio.fim, dia)),
    }));
}

/**
 * A faixa de horas da grade: cobre o expediente dos recursos e dos dias mostrados e as reservas
 * (inclusive as fora do expediente), arredondada para a hora cheia. Sem nada, 7 h às 19 h.
 *
 * @param {{ dias: DiaDoQuadro[], recursos: object[], reservas: ReservaDaGrade[] }} entrada
 * @returns {Faixa}
 */
export function faixaDaGrade({ dias, recursos, reservas }) {
  const pontas = [];

  for (const dia of dias) {
    for (const recurso of recursos) {
      for (const intervalo of expedienteDoDia(recurso, dia)) {
        pontas.push(intervalo.inicio, intervalo.fim);
      }
    }

    for (const reserva of reservas.filter((item) => reservaNoDia(item, dia))) {
      pontas.push(
        Math.max(0, minutosNoDia(reserva.inicio, dia)),
        Math.min(MINUTOS_POR_DIA, minutosNoDia(reserva.fim, dia)),
      );
    }
  }

  if (pontas.length === 0) {
    return { ...FAIXA_PADRAO };
  }

  const inicio = Math.floor(Math.min(...pontas) / MINUTOS_POR_HORA) * MINUTOS_POR_HORA;
  const fim = Math.ceil(Math.max(...pontas) / MINUTOS_POR_HORA) * MINUTOS_POR_HORA;

  return { inicio, fim: Math.max(fim, inicio + MINUTOS_POR_HORA) };
}

/**
 * Posição de um trecho na coluna, em porcentagem da faixa.
 *
 * @param {Faixa} trecho
 * @param {Faixa} faixa
 * @returns {{ topo: number, altura: number }}
 */
export function posicaoNaFaixa(trecho, faixa) {
  const total = faixa.fim - faixa.inicio;
  const inicio = Math.max(trecho.inicio, faixa.inicio);
  const fim = Math.min(Math.max(trecho.fim, inicio + DURACAO_MINIMA_VISUAL), faixa.fim);

  return {
    topo: ((inicio - faixa.inicio) / total) * 100,
    altura: (Math.max(fim - inicio, 0) / total) * 100,
  };
}

/**
 * Colisão: blocos que se sobrepõem dividem a largura. Cada bloco recebe a `coluna` (a primeira
 * livre) e o total de `colunas` do grupo de blocos encadeados, para a tela dividir por igual.
 *
 * @param {{ id: string, inicio: number, fim: number }[]} blocos  minutos
 * @returns {Map<string, { coluna: number, colunas: number }>}
 */
export function dividirColunas(blocos) {
  const ordenados = [...blocos].sort(
    (a, b) => a.inicio - b.inicio || a.fim - b.fim || a.id.localeCompare(b.id),
  );
  const resultado = new Map();
  let grupo = [];
  let fimDoGrupo = -Infinity;

  const fecharGrupo = () => {
    const colunas = Math.max(1, ...grupo.map((item) => item.coluna + 1));

    for (const item of grupo) {
      resultado.set(item.id, { coluna: item.coluna, colunas });
    }

    grupo = [];
  };

  for (const bloco of ordenados) {
    // Um bloco que começa DEPOIS de todos os do grupo terminarem abre um grupo novo.
    if (grupo.length > 0 && bloco.inicio >= fimDoGrupo) {
      fecharGrupo();
      fimDoGrupo = -Infinity;
    }

    const ocupadas = new Set(
      grupo.filter((item) => item.fim > bloco.inicio).map((item) => item.coluna),
    );
    let coluna = 0;

    while (ocupadas.has(coluna)) {
      coluna += 1;
    }

    grupo.push({ id: bloco.id, fim: bloco.fim, coluna });
    fimDoGrupo = Math.max(fimDoGrupo, bloco.fim);
  }

  if (grupo.length > 0) {
    fecharGrupo();
  }

  return resultado;
}

/**
 * Os blocos de uma coluna (recurso num dia): cada reserva com o trecho do dia, a posição e a
 * divisão de largura da colisão. As canceladas só entram com `comCanceladas`.
 *
 * @param {ReservaDaGrade[]} reservas  as do recurso
 * @param {DiaDoQuadro} dia
 * @param {Faixa} faixa
 * @param {{ comCanceladas?: boolean }} [opcoes]
 */
export function blocosDaColuna(reservas, dia, faixa, { comCanceladas = false } = {}) {
  const duracaoDoDia = minutosNoDia(dia.fim, dia);
  const visiveis = reservas
    .filter((reserva) => reservaNoDia(reserva, dia) && (comCanceladas || reservaAtiva(reserva)))
    .map((reserva) => ({
      reserva,
      inicio: Math.max(0, minutosNoDia(reserva.inicio, dia)),
      fim: Math.min(duracaoDoDia, minutosNoDia(reserva.fim, dia)),
    }));
  const colisao = dividirColunas(
    visiveis.map((bloco) => ({
      id: bloco.reserva.id,
      inicio: bloco.inicio,
      fim: Math.max(bloco.fim, bloco.inicio + DURACAO_MINIMA_VISUAL),
    })),
  );

  return visiveis.map((bloco) => ({
    ...bloco,
    ...posicaoNaFaixa(bloco, faixa),
    ...colisao.get(bloco.reserva.id),
  }));
}

/**
 * Os horários livres do recurso no dia, sem olhar o serviço: o expediente menos as reservas
 * ativas e os bloqueios. É a "mancha" livre da grade; o horário exato de cada serviço vem do
 * back na hora de agendar.
 *
 * @param {object} recurso  com `expediente` e `bloqueios`
 * @param {ReservaDaGrade[]} reservas  as do recurso
 * @param {DiaDoQuadro} dia
 * @param {number} [minimo]  descarta trechos menores que isso (minutos)
 * @returns {Faixa[]}
 */
export function intervalosLivres(recurso, reservas, dia, minimo = PASSO_DA_GRADE) {
  const ocupados = [
    ...reservas
      .filter((reserva) => reservaAtiva(reserva) && reservaNoDia(reserva, dia))
      .map((reserva) => ({
        inicio: minutosNoDia(reserva.inicio, dia),
        fim: minutosNoDia(reserva.fim, dia),
      })),
    ...bloqueiosDoDia(recurso, dia).map((bloqueio) => ({
      inicio: bloqueio.inicioMin,
      fim: bloqueio.fimMin,
    })),
  ].sort((a, b) => a.inicio - b.inicio);
  const livres = [];

  for (const turno of expedienteDoDia(recurso, dia)) {
    let cursor = turno.inicio;

    for (const ocupado of ocupados) {
      if (ocupado.fim <= cursor || ocupado.inicio >= turno.fim) {
        continue;
      }

      if (ocupado.inicio > cursor) {
        livres.push({ inicio: cursor, fim: ocupado.inicio });
      }

      cursor = Math.max(cursor, ocupado.fim);
    }

    if (cursor < turno.fim) {
      livres.push({ inicio: cursor, fim: turno.fim });
    }
  }

  return livres.filter((trecho) => trecho.fim - trecho.inicio >= minimo);
}

/**
 * O minuto sob o ponteiro, ajustado ao passo da grade.
 *
 * @param {{ y: number, topo: number, altura: number }} ponteiro  em pixels
 * @param {Faixa} faixa
 * @param {number} [passo]
 */
export function minutoSobOPonteiro({ y, topo, altura }, faixa, passo = PASSO_DA_GRADE) {
  const proporcao = Math.min(1, Math.max(0, (y - topo) / altura));
  const minutos = faixa.inicio + proporcao * (faixa.fim - faixa.inicio);

  return Math.round(minutos / passo) * passo;
}

/**
 * Onde o bloco cai ao soltar: o início fica no passo e dentro da faixa, sem o fim passar dela.
 *
 * @param {{ minuto: number, duracao: number }} alvo  minuto sob o ponteiro e duração da reserva
 * @param {Faixa} faixa
 */
export function inicioDoSolto({ minuto, duracao }, faixa) {
  return Math.min(Math.max(minuto, faixa.inicio), Math.max(faixa.inicio, faixa.fim - duracao));
}

/**
 * Atalho de aviso (a decisão é do back): o novo horário bate numa reserva ativa do recurso?
 *
 * @param {{ inicio: string, fim: string }} destino  ISO
 * @param {ReservaDaGrade[]} reservas  as do recurso
 * @param {string} exceto  a reserva que está sendo movida
 */
export function bateEmOutraReserva(destino, reservas, exceto) {
  return reservas.some(
    (reserva) =>
      reserva.id !== exceto &&
      reservaAtiva(reserva) &&
      Date.parse(reserva.inicio) < Date.parse(destino.fim) &&
      Date.parse(reserva.fim) > Date.parse(destino.inicio),
  );
}

/**
 * Para onde o foco vai com as setas entre os blocos: Cima e Baixo andam na mesma coluna; Esquerda
 * e Direita vão à coluna vizinha, no bloco que começa mais perto do atual.
 *
 * @param {{ id: string, coluna: number, inicio: number }[]} blocos  de toda a grade
 * @param {string} idAtual
 * @param {string} tecla
 * @returns {string | null}  o id do próximo, ou `null` se não há para onde ir
 */
export function proximoBloco(blocos, idAtual, tecla) {
  const atual = blocos.find((bloco) => bloco.id === idAtual);

  if (!atual) {
    return blocos[0]?.id ?? null;
  }

  const daColuna = (coluna) =>
    blocos.filter((bloco) => bloco.coluna === coluna).sort((a, b) => a.inicio - b.inicio);

  if (tecla === 'ArrowDown' || tecla === 'ArrowUp') {
    const lista = daColuna(atual.coluna);
    const indice =
      lista.findIndex((bloco) => bloco.id === idAtual) + (tecla === 'ArrowDown' ? 1 : -1);

    return lista[indice]?.id ?? null;
  }

  if (tecla === 'ArrowRight' || tecla === 'ArrowLeft') {
    const passo = tecla === 'ArrowRight' ? 1 : -1;
    const colunas = [...new Set(blocos.map((bloco) => bloco.coluna))].sort((a, b) => a - b);
    let indice = colunas.indexOf(atual.coluna) + passo;

    while (indice >= 0 && indice < colunas.length) {
      const candidatos = daColuna(colunas[indice]);

      if (candidatos.length > 0) {
        return candidatos.reduce((melhor, bloco) =>
          Math.abs(bloco.inicio - atual.inicio) < Math.abs(melhor.inicio - atual.inicio)
            ? bloco
            : melhor,
        ).id;
      }

      indice += passo;
    }
  }

  return null;
}

/**
 * As colunas da visão. No DIA, cada recurso é uma coluna do mesmo dia; na SEMANA, cada dia é uma
 * coluna do mesmo recurso (a semana mostra um recurso por vez: o escolhido ou o primeiro).
 *
 * @param {{ visao: 'dia' | 'semana', dias: DiaDoQuadro[], recursos: { id: string, nome: string }[],
 *   recursoId?: string }} entrada
 * @returns {{ chave: string, dia: DiaDoQuadro, recurso: object }[]}
 */
export function colunasDaVisao({ visao, dias, recursos, recursoId = '' }) {
  if (dias.length === 0 || recursos.length === 0) {
    return [];
  }

  if (visao === 'semana') {
    const recurso = recursos.find((item) => item.id === recursoId) ?? recursos[0];

    return dias.map((dia) => ({ chave: `${recurso.id}:${dia.data}`, dia, recurso }));
  }

  const visiveis = recursoId ? recursos.filter((item) => item.id === recursoId) : recursos;

  return visiveis.map((recurso) => ({
    chave: `${recurso.id}:${dias[0].data}`,
    dia: dias[0],
    recurso,
  }));
}
