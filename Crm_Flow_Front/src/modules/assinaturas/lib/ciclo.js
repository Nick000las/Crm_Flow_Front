/**
 * @file O ciclo da assinatura (M9.2, M9.4, M9.6 e M9.8): situações, datas, cobranças e histórico em português, e o
 * que dá para fazer em cada situação. As datas são dias (`AAAA-MM-DD`), e o fim de um período vem como o
 * primeiro dia do seguinte. Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { formatarDia } from '../../financeiro/lib/financeiro.js';
import { lerPaginaDaUrl } from './assinaturas.js';
import { rotuloDaForma } from './catalogo.js';

export const TRIAL = 'trial';
export const ATIVA = 'ativa';
export const PAUSADA = 'pausada';
export const CANCELADA = 'cancelada';
export const CANCELAMENTO_AGENDADO = 'cancelamento_agendado';
export const INADIMPLENTE = 'inadimplente';
export const SUSPENSA = 'suspensa';

const SITUACOES = Object.freeze({
  [TRIAL]: { rotulo: 'Em teste', variante: 'info' },
  [ATIVA]: { rotulo: 'Ativa', variante: 'success' },
  [PAUSADA]: { rotulo: 'Pausada', variante: 'warning' },
  [INADIMPLENTE]: { rotulo: 'Inadimplente', variante: 'destructive' },
  [SUSPENSA]: { rotulo: 'Suspensa', variante: 'destructive' },
  [CANCELADA]: { rotulo: 'Cancelada', variante: 'outline' },
  [CANCELAMENTO_AGENDADO]: { rotulo: 'Cancelamento agendado', variante: 'warning' },
});

/** @param {string} situacao */
export const situacaoDaAssinatura = (situacao) =>
  SITUACOES[situacao] ?? { rotulo: situacao, variante: 'outline' };

/** A migração desfeita vem como `cancelada`, mas a empresa continua ativa. @param {any} assinatura */
export const seloDe = ({ situacao, migracao }) =>
  migracao?.desfeita
    ? { rotulo: 'Migração desfeita', variante: 'outline' }
    : situacaoDaAssinatura(situacao);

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

/** "1 dia", "3 dias". */
export const contar = (quantos, um, varios) => `${quantos} ${quantos === 1 ? um : varios}`;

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

// O selo é um só: o atraso e a suspensão escondem a pausa e o cancelamento. Estes olham os campos.

/** A pausa já começou; antes disso, `pausa.em` traz o dia. */
export const estaPausada = ({ pausa }) => Boolean(pausa) && !pausa.em;

export const temCancelamentoAgendado = ({ cancelamento, canceladaEm }) =>
  Boolean(cancelamento) && !canceladaEm;

/** O próximo acontecimento da assinatura, para a lista. */
export function textoDoMomento(assinatura) {
  const { situacao, trialAte, periodo, pausa, cancelamento, canceladaEm } = assinatura;

  if (canceladaEm) {
    return `${assinatura.migracao?.desfeita ? 'Desfeita' : 'Cancelada'} em ${formatarDia(canceladaEm)}`;
  }

  if (temCancelamentoAgendado(assinatura)) {
    return `Cancela em ${formatarDia(cancelamento.em)}`;
  }

  if (situacao === SUSPENSA) {
    return 'Cobrança parada';
  }

  if (trialAte) {
    return `Teste até ${formatarDia(trialAte)}`;
  }

  if (estaPausada(assinatura)) {
    return pausa.voltaEm ? `Volta em ${formatarDia(pausa.voltaEm)}` : 'Sem data de volta';
  }

  return pausa
    ? `Pausa em ${formatarDia(pausa.em)}`
    : `Renova em ${formatarDia(periodo?.renovaEm)}`;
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
export function acoesDaAssinatura(assinatura, podeEditar) {
  const { situacao, troca, pausa, cupom } = assinatura;
  const viva = podeEditar && situacao !== CANCELADA;
  const semCancelamento = viva && !temCancelamentoAgendado(assinatura);

  return {
    trocar: semCancelamento && situacao !== SUSPENSA && !troca,
    cupom: semCancelamento,
    tirarCupom: semCancelamento && Boolean(cupom),
    pausar: semCancelamento && situacao === ATIVA && !pausa,
    cancelar: viva,
    desfazer: viva,
    desfazerMigracao: viva && assinatura.migracao?.podeDesfazer === true,
    // A pausa agendada também: com a empresa suspensa, a API recusa.
    desfazerPausa: viva && situacao !== SUSPENSA,
    // Também na cancelada: a dívida fica.
    operarCobranca: podeEditar,
  };
}

// ─── Cobranças ──────────────────────────────────────────────────────────────

const TIPOS_DE_COBRANCA = Object.freeze({
  periodo: 'Período',
  rateio: 'Diferença da troca',
  encerramento: 'Encerramento',
});

export const tipoDaCobranca = (tipo) => TIPOS_DE_COBRANCA[tipo] ?? tipo;

export const COBRANCA_ABERTA = 'aberta';
export const COBRANCA_PAGA = 'paga';

/** `quitada` é "nada a pagar" (gratuita, coberta por crédito ou por desconto), e não "paga". */
const ESTADOS_DA_COBRANCA = Object.freeze({
  [COBRANCA_ABERTA]: { rotulo: 'Em aberto', variante: 'outline' },
  [COBRANCA_PAGA]: { rotulo: 'Paga', variante: 'success' },
  quitada: { rotulo: 'Sem valor a cobrar', variante: 'secondary' },
});

/** @param {{ estado: string, descontoCentavos?: number }} cobranca */
export const estadoDaCobranca = ({ estado, descontoCentavos }) =>
  estado === 'quitada' && descontoCentavos > 0
    ? { rotulo: 'Quitada com desconto', variante: 'secondary' }
    : (ESTADOS_DA_COBRANCA[estado] ?? { rotulo: estado, variante: 'outline' });

// ─── Histórico ──────────────────────────────────────────────────────────────

const DEBITO_FALHOU = 'debito_falhou';

const EVENTOS = Object.freeze({
  criada: 'Assinatura criada',
  migrada: 'Migrada: já pagava por fora',
  migracao_desfeita: 'Migração desfeita',
  ativada: 'A assinatura começou a valer',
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
  paga: 'Pagamento registrado',
  aviso_enviado: 'Aviso de cobrança enviado',
  inadimplente: 'Ficou inadimplente',
  suspensa: 'Suspensa',
  regularizada: 'Não há mais nada vencido',
  reativada: 'Reativada',
  pagamento_desfeito: 'Pagamento desfeito',
  reembolsada: 'Reembolso registrado',
  desconto_dado: 'Desconto dado',
  desconto_desfeito: 'Desconto desfeito',
  vencimento_adiado: 'Vencimento adiado',
  cartao_recusado: 'Cartão recusado',
  contestada: 'O cliente contestou a compra no cartão',
  sobra_devolvida: 'Pagamento sem cobrança devolvido',
  pix_automatico_ativado: 'Pix Automático ativado',
  pix_automatico_encerrado: 'Pix Automático encerrado',
  nota_emitida: 'Nota fiscal emitida',
  nota_cancelada: 'Nota fiscal cancelada',
  [DEBITO_FALHOU]: 'Débito do Pix Automático não realizado',
});

const ENCERRADO_POR = Object.freeze({
  cliente: 'Pelo cliente, no banco',
  banco: 'Pelo banco',
  matiz: 'Pela Matiz',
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

/** @param {number} [atraso] dias depois do vencimento */
function textoDoAtraso(atraso) {
  if (typeof atraso !== 'number') {
    return null;
  }

  return atraso === 0 ? 'No dia do vencimento' : `${contar(atraso, 'dia', 'dias')} de atraso`;
}

/** "R$ 50,00 (10%), no lugar de R$ 20,00". */
function textoDoDescontoDado({ descontoCentavos, percentual, antesCentavos }) {
  if (!descontoCentavos) {
    return null;
  }

  const emPercentual =
    typeof percentual === 'number' ? ` (${percentual.toLocaleString('pt-BR')}%)` : '';

  return [
    `${textoDeCentavos(descontoCentavos)}${emPercentual}`,
    antesCentavos > 0 && `no lugar de ${textoDeCentavos(antesCentavos)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** O cancelamento e a pausa mandam `null` quando o dia não está marcado. */
function textoSemDia(tipo, { em, voltaEm }) {
  if (tipo === 'cancelamento_agendado' && em === null) {
    return 'Vale no fim do teste';
  }

  return ['pausa_agendada', 'pausada'].includes(tipo) && voltaEm === null
    ? 'Sem data de volta'
    : null;
}

/** Cada tipo guarda os seus `dados`: mostra os que vierem. @param {{ tipo: string, dados?: any }} evento */
export function descreverEvento({ tipo, dados }) {
  const { plano, ciclo, addons, antes, cupom, em, periodoInicio, voltaEm, motivo } = dados ?? {};
  const { valorCentavos, vencimento, pagoEm, devolvidoEm, forma, de, para } = dados ?? {};
  const { atraso, destinatarios, primeiroVencimento, tentativa, final, por, numero } = dados ?? {};
  const detalhes = [
    plano &&
      [antes?.plano && antes.plano !== plano && `De ${antes.plano} para`, plano]
        .filter(Boolean)
        .join(' '),
    ciclo && rotuloDoCiclo(ciclo).toLowerCase(),
    addons?.length > 0 && `Add-ons: ${textoDosAddons(addons)}`,
    acertoDaTroca(dados?.rateioCentavos),
    cupom && `Cupom ${cupom}`,
    comData('Primeira cobrança em', primeiroVencimento),
    comData('Período a partir de', periodoInicio),
    comData('Vale em', em),
    comData('Volta em', voltaEm),
    textoSemDia(tipo, dados ?? {}),
    numero && `Nº ${numero}`,
    valorCentavos > 0 && textoDeCentavos(valorCentavos),
    textoDoDescontoDado(dados ?? {}),
    comData('Vencimento', vencimento),
    comData('Pago em', pagoEm),
    comData('Devolvido em', devolvidoEm),
    forma && rotuloDaForma(forma),
    de && para && `De ${formatarDia(de)} para ${formatarDia(para)}`,
    textoDoAtraso(atraso),
    final && `Cartão final ${final}`,
    tentativa > 0 && `Tentativa ${tentativa}`,
    typeof destinatarios === 'number' && contar(destinatarios, 'destinatário', 'destinatários'),
    por && (ENCERRADO_POR[por] ?? por),
    // No débito, o motivo é um código do banco, em inglês.
    motivo && `${tipo === DEBITO_FALHOU ? 'Código do banco' : 'Motivo'}: ${motivo}`,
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
