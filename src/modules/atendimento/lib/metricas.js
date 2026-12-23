/**
 * @file Regras puras de exibição dos números do atendimento: período da URL, atalhos de período,
 * durações, taxas e rótulos dos motivos de transbordo.
 */
import { TEXTOS_METRICAS as T } from './metricas-textos.js';

const FORMATO_DO_DIA = /^\d{4}-\d{2}-\d{2}$/;
const MS_POR_DIA = 86_400_000;
const SEGUNDOS_POR_MINUTO = 60;
const MINUTOS_POR_HORA = 60;
const HORAS_POR_DIA = 24;
const CEM = 100;
const DIAS_MAXIMOS = 366;

/** Atalhos de período, em dias terminando hoje. */
export const ATALHOS_DE_PERIODO = Object.freeze([7, 30, 90]);

/** @param {string} dia `AAAA-MM-DD` @returns {number} NaN se o dia não existe */
function instante(dia) {
  const [ano, mes, d] = dia.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, d));

  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === d
    ? data.getTime()
    : Number.NaN;
}

/** @param {unknown} dia */
export function diaValido(dia) {
  return typeof dia === 'string' && FORMATO_DO_DIA.test(dia) && Number.isFinite(instante(dia));
}

/** @param {Date} data @returns {string} `AAAA-MM-DD` no calendário local */
export function diaLocal(data) {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');

  return `${data.getFullYear()}-${mes}-${dia}`;
}

/**
 * Período da URL; `null` quando falta uma ponta, alguma é inválida, está invertido ou passa de 366
 * dias (a página volta ao padrão em vez de mandar uma consulta que o back recusa).
 *
 * @param {string | null} de
 * @param {string | null} ate
 * @returns {{ de: string, ate: string } | null}
 */
export function periodoDaUrl(de, ate) {
  if (!diaValido(de) || !diaValido(ate)) {
    return null;
  }

  const dias = Math.round((instante(ate) - instante(de)) / MS_POR_DIA) + 1;

  return dias >= 1 && dias <= DIAS_MAXIMOS ? { de, ate } : null;
}

/**
 * Os últimos N dias terminando hoje (calendário do navegador).
 *
 * @param {number} dias
 * @param {Date} [hoje]
 */
export function ultimosDias(dias, hoje = new Date()) {
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (dias - 1));

  return { de: diaLocal(inicio), ate: diaLocal(hoje) };
}

/** `2026-05-10` → `10/05`. @param {string} dia */
export function textoDoDia(dia) {
  const [, mes, d] = String(dia).split('-');

  return mes && d ? `${d}/${mes}` : String(dia);
}

/** `2026-05-10` → `10/05/2026`. @param {string} dia */
export function textoDoDiaCompleto(dia) {
  const [ano, mes, d] = String(dia).split('-');

  return ano && mes && d ? `${d}/${mes}/${ano}` : String(dia);
}

/** `7` → `07h`. @param {number} hora */
export const textoDaHora = (hora) => `${String(hora).padStart(2, '0')}h`;

/**
 * Duração legível: `45 s`, `2 min 10 s`, `1 h 05 min`, `1 d 3 h`; `—` sem amostra.
 *
 * @param {number | null | undefined} segundos
 */
export function textoDaDuracao(segundos) {
  if (segundos === null || segundos === undefined || !Number.isFinite(segundos)) {
    return T.semDado;
  }

  const total = Math.max(0, Math.round(segundos));

  if (total < SEGUNDOS_POR_MINUTO) {
    return `${total} s`;
  }

  const minutosTotais = Math.floor(total / SEGUNDOS_POR_MINUTO);

  if (minutosTotais < MINUTOS_POR_HORA) {
    const resto = total % SEGUNDOS_POR_MINUTO;

    return resto ? `${minutosTotais} min ${resto} s` : `${minutosTotais} min`;
  }

  const horasTotais = Math.floor(minutosTotais / MINUTOS_POR_HORA);

  if (horasTotais < HORAS_POR_DIA) {
    const minutos = String(minutosTotais % MINUTOS_POR_HORA).padStart(2, '0');

    return `${horasTotais} h ${minutos} min`;
  }

  const horas = horasTotais % HORAS_POR_DIA;
  const dias = Math.floor(horasTotais / HORAS_POR_DIA);

  return horas ? `${dias} d ${horas} h` : `${dias} d`;
}

/** Taxa de 0 a 1 em %, com vírgula; `—` sem base. @param {number | null | undefined} taxa */
export function textoDaTaxa(taxa) {
  if (taxa === null || taxa === undefined || !Number.isFinite(taxa)) {
    return T.semDado;
  }

  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(taxa * CEM)}%`;
}

/** @param {number} n */
export const textoDoNumero = (n) => new Intl.NumberFormat('pt-BR').format(n ?? 0);

/**
 * O motivo do transbordo em português; código que a tela não conhece vira "Outro motivo" (nunca o
 * código cru).
 *
 * @param {string} motivo
 */
export function rotuloDoMotivo(motivo) {
  return T.motivos[motivo] ?? T.motivoDesconhecido;
}

/** O gatilho que disparou o transbordo. @param {string} gatilho */
export function rotuloDoGatilho(gatilho) {
  return T.gatilhos[gatilho] ?? T.gatilhoDesconhecido;
}

/**
 * Sem nenhuma conversa, mensagem nem ganho influenciado no período: o painel mostra o estado vazio.
 *
 * @param {{ resumo?: { conversas?: number, mensagensRecebidas?: number },
 *   receitaInfluenciada?: { negocios?: number } } | null | undefined} metricas
 */
export function periodoSemMovimento(metricas) {
  return (
    !metricas?.resumo?.conversas &&
    !metricas?.resumo?.mensagensRecebidas &&
    !metricas?.receitaInfluenciada?.negocios
  );
}

/**
 * As etapas do funil da conversa com o rótulo, a taxa escrita e a largura da barra (0 a 100, sobre
 * as iniciadas). Etapa que a tela não conhece fica de fora.
 *
 * @param {{ etapa: string, conversas: number, taxa: number | null }[]} [funil]
 */
export function etapasDoFunil(funil) {
  return (funil ?? [])
    .filter(({ etapa }) => T.etapasDoFunil[etapa])
    .map(({ etapa, conversas, taxa }) => ({
      etapa,
      conversas,
      rotulo: T.etapasDoFunil[etapa],
      taxa: textoDaTaxa(taxa),
      largura: Math.min(CEM, Math.max(0, (taxa ?? 0) * CEM)),
    }));
}
