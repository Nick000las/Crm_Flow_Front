/**
 * @file O ciclo da assinatura (M9.2): situações, datas, cobranças e histórico em português, e o que dá
 * para fazer em cada situação. As datas são dias (`AAAA-MM-DD`), e o fim de um período vem como o
 * primeiro dia do seguinte. Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { formatarDia } from '../../financeiro/lib/financeiro.js';
import { lerPaginaDaUrl } from './assinaturas.js';

export const TRIAL = 'trial';
export const ATIVA = 'ativa';
export const PAUSADA = 'pausada';
export const CANCELADA = 'cancelada';
export const CANCELAMENTO_AGENDADO = 'cancelamento_agendado';

export const SEM_ENVIO =
  'As cobranças ainda não são enviadas ao cliente nem recebidas por aqui: elas servem só de registro.';

const SITUACOES = Object.freeze({
  [TRIAL]: { rotulo: 'Em teste', variante: 'info' },
  [ATIVA]: { rotulo: 'Ativa', variante: 'success' },
  [PAUSADA]: { rotulo: 'Pausada', variante: 'warning' },
  inadimplente: { rotulo: 'Inadimplente', variante: 'destructive' },
  [CANCELADA]: { rotulo: 'Cancelada', variante: 'outline' },
  [CANCELAMENTO_AGENDADO]: { rotulo: 'Cancelamento agendado', variante: 'warning' },
});

/** @param {string} situacao */
export const situacaoDaAssinatura = (situacao) =>
  SITUACOES[situacao] ?? { rotulo: situacao, variante: 'outline' };

/** @param {string[]} [chaves] de `opcoes.situacoesDaAssinatura` */
export const opcoesDeSituacao = (chaves = []) =>
  chaves.map((valor) => ({ valor, rotulo: situacaoDaAssinatura(valor).rotulo }));

const CICLOS = Object.freeze({
  mensal: { rotulo: 'Mensal', porCiclo: 'por mês' },
  anual: { rotulo: 'Anual', porCiclo: 'por ano' },
});

export const rotuloDoCiclo = (ciclo) => CICLOS[ciclo]?.rotulo ?? ciclo;

/** "R$ 309,00 por mês". */
export const textoDoValor = ({ valorCentavos, ciclo }) =>
  [textoDeCentavos(valorCentavos), CICLOS[ciclo]?.porCiclo].filter(Boolean).join(' ');

/** "Usuário extra (3), Canal extra (1)" ou "Nenhum". */
export const textoDosAddons = (addons = []) =>
  addons.map(({ nome, quantidade }) => `${nome} (${quantidade})`).join(', ') || 'Nenhum';

const UM_DIA_MS = 86_400_000;

/** @param {string} dia @param {number} quantos */
export function somarDias(dia, quantos) {
  return new Date(Date.parse(`${dia}T00:00:00Z`) + quantos * UM_DIA_MS).toISOString().slice(0, 10);
}

/** O `fim` da API é o primeiro dia do próximo período; a tela mostra o último deste. */
export function textoDoPeriodo(inicio, fim) {
  const ultimo = somarDias(fim, -1);

  return ultimo > inicio
    ? `De ${formatarDia(inicio)} a ${formatarDia(ultimo)}`
    : formatarDia(inicio);
}

/** O próximo acontecimento da assinatura, para a lista. */
export function textoDoMomento({ situacao, trialAte, periodo, pausa, cancelamento, canceladaEm }) {
  switch (situacao) {
    case TRIAL:
      return `Teste até ${formatarDia(trialAte)}`;
    case PAUSADA:
      return pausa?.voltaEm ? `Volta em ${formatarDia(pausa.voltaEm)}` : 'Sem data de volta';
    case CANCELADA:
      return `Cancelada em ${formatarDia(canceladaEm)}`;
    case CANCELAMENTO_AGENDADO:
      return `Cancela em ${formatarDia(cancelamento?.em)}`;
    default:
      return pausa
        ? `Pausa em ${formatarDia(pausa.em)}`
        : `Renova em ${formatarDia(periodo?.renovaEm)}`;
  }
}

/** O acerto que espera a próxima cobrança, ou `null`. @param {number} ajusteCentavos */
export function textoDoAjuste(ajusteCentavos) {
  if (!ajusteCentavos) {
    return null;
  }

  return ajusteCentavos > 0
    ? `${textoDeCentavos(ajusteCentavos)} a somar na próxima cobrança`
    : `${textoDeCentavos(-ajusteCentavos)} de crédito para as próximas cobranças`;
}

/**
 * O que a pessoa pode pedir agora. O back confere de novo.
 *
 * @param {any} assinatura
 * @param {boolean} podeEditar
 */
export function acoesDaAssinatura({ situacao, troca, pausa, cupom }, podeEditar) {
  const viva = podeEditar && situacao !== CANCELADA;
  const semCancelamento = viva && situacao !== CANCELAMENTO_AGENDADO;

  return {
    trocar: semCancelamento && !troca,
    cupom: semCancelamento,
    tirarCupom: semCancelamento && Boolean(cupom),
    pausar: semCancelamento && situacao === ATIVA && !pausa,
    cancelar: viva,
    desfazer: viva,
  };
}

// ─── Cobranças ──────────────────────────────────────────────────────────────

const TIPOS_DE_COBRANCA = Object.freeze({
  periodo: 'Período',
  rateio: 'Diferença da troca',
  encerramento: 'Encerramento',
});

export const tipoDaCobranca = (tipo) => TIPOS_DE_COBRANCA[tipo] ?? tipo;

/** `quitada` é "nada a pagar" (gratuita ou coberta por crédito), e não "paga". */
const ESTADOS_DA_COBRANCA = Object.freeze({
  aberta: { rotulo: 'Em aberto', variante: 'outline' },
  quitada: { rotulo: 'Sem valor a cobrar', variante: 'secondary' },
});

export const estadoDaCobranca = (estado) =>
  ESTADOS_DA_COBRANCA[estado] ?? { rotulo: estado, variante: 'outline' };

// ─── Histórico ──────────────────────────────────────────────────────────────

const EVENTOS = Object.freeze({
  criada: 'Assinatura criada',
  ativada: 'O teste acabou e a assinatura ficou ativa',
  renovada: 'Renovada',
  troca_feita: 'Troca feita',
  troca_agendada: 'Troca agendada',
  troca_desfeita: 'Troca agendada desfeita',
  cupom_aplicado: 'Cupom aplicado',
  cupom_removido: 'Cupom retirado',
  pausa_agendada: 'Pausa agendada',
  pausa_desfeita: 'Pausa agendada desfeita',
  pausada: 'Pausada',
  retomada: 'Retomada',
  cancelamento_agendado: 'Cancelamento agendado',
  cancelamento_desfeito: 'Cancelamento agendado desfeito',
  cancelada: 'Cancelada',
});

const comData = (rotulo, dia) => dia && `${rotulo} ${formatarDia(dia)}`;

function acertoDaTroca(rateioCentavos) {
  if (!rateioCentavos) {
    return null;
  }

  return rateioCentavos > 0
    ? `Diferença de ${textoDeCentavos(rateioCentavos)}`
    : `Crédito de ${textoDeCentavos(-rateioCentavos)}`;
}

/** Cada tipo guarda os seus `dados`: mostra os que vierem. @param {{ tipo: string, dados?: any }} evento */
export function descreverEvento({ tipo, dados }) {
  const { plano, ciclo, addons, antes, cupom, em, periodoInicio, voltaEm, motivo } = dados ?? {};
  const detalhes = [
    plano &&
      [antes?.plano && antes.plano !== plano && `De ${antes.plano} para`, plano]
        .filter(Boolean)
        .join(' '),
    ciclo && rotuloDoCiclo(ciclo).toLowerCase(),
    addons?.length > 0 && `Add-ons: ${textoDosAddons(addons)}`,
    acertoDaTroca(dados?.rateioCentavos),
    cupom && `Cupom ${cupom}`,
    comData('Período a partir de', periodoInicio),
    comData('Vale em', em),
    comData('Volta em', voltaEm),
    motivo && `Motivo: ${motivo}`,
  ];

  return { titulo: EVENTOS[tipo] ?? tipo, detalhe: detalhes.filter(Boolean).join(' · ') };
}

// ─── Lista ──────────────────────────────────────────────────────────────────

/** Filtro da URL. A situação desconhecida é descartada. @param {URLSearchParams} params */
export function lerFiltroDeAssinaturas(params) {
  const situacao = params.get('situacao') ?? '';

  return {
    busca: params.get('busca') ?? '',
    situacao: Object.hasOwn(SITUACOES, situacao) ? situacao : '',
    planoId: params.get('planoId') ?? '',
    ...lerPaginaDaUrl(params),
  };
}
