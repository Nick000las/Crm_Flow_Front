/**
 * @file Cobrança pelo Asaas (M9.3): como cada cliente é cobrado, a situação de uma cobrança lá e o que o
 * cliente pagou fora do lugar. O cartão é digitado na página do Asaas, nunca aqui. Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { formatarDia } from '../../financeiro/lib/financeiro.js';
import { rotuloDaForma } from './catalogo.js';

export const MANUAL = 'manual';
export const ASAAS = 'asaas';

export const OPCOES_DE_ORIGEM = Object.freeze([
  { valor: MANUAL, rotulo: 'Manual' },
  { valor: ASAAS, rotulo: 'Asaas' },
]);

/** Os campos sem os quais o Asaas não aceita o cliente. */
export const DADOS_PARA_O_ASAAS = Object.freeze(['razaoSocial', 'documento', 'emailCobranca']);

/** @param {{ asaas?: { configurado: boolean, ambiente: string | null } } | undefined} opcoes */
export function situacaoDoAsaas(opcoes) {
  const configurado = opcoes?.asaas?.configurado === true;

  return { configurado, deTestes: configurado && opcoes.asaas.ambiente === 'sandbox' };
}

/** @param {any} cliente */
export const pagaPeloAsaas = (cliente) => cliente?.cobranca?.origem === ASAAS;

/** Como a cobrança chega a este cliente. @param {any} cliente */
export const textoDoEnvio = (cliente) =>
  pagaPeloAsaas(cliente)
    ? 'O cliente recebe a cobrança por e-mail, com o link do Asaas. Quando ele pagar, a baixa aparece sozinha.'
    : 'Este cliente é cobrado à mão: a cobrança não é enviada por aqui. Quando ele pagar, registre o pagamento na cobrança.';

// ─── Cliente ────────────────────────────────────────────────────────────────

/** @param {any} cliente */
export const valoresDaCobranca = ({ cobranca }) => ({
  origem: cobranca?.origem ?? MANUAL,
  cartaoAutomatico: cobranca?.cartaoAutomatico === true,
});

/** Sempre os dois campos: sem `cartaoAutomatico`, a API desliga o cartão. */
export const corpoDaCobranca = ({ origem, cartaoAutomatico }) => ({
  origem,
  cartaoAutomatico: origem === ASAAS && cartaoAutomatico,
});

/** Rótulo e valor de cada linha do cartão da ficha. @param {any} cliente */
export function dadosDaCobranca({ cobranca }) {
  const { cartao } = cobranca ?? {};
  const { origem, cartaoAutomatico } = valoresDaCobranca({ cobranca });

  if (origem !== ASAAS) {
    return [['Origem', 'Manual']];
  }

  return [
    ['Origem', 'Asaas'],
    ['Cartão automático', cartaoAutomatico ? 'Ligado' : 'Desligado'],
    cartaoAutomatico && [
      'Cartão guardado',
      cartao
        ? [cartao.bandeira, `final ${cartao.final}`].filter(Boolean).join(' ')
        : 'Começa depois do primeiro pagamento com cartão',
    ],
  ].filter(Boolean);
}

/**
 * O que a mudança faz, antes de confirmar; `null` se nada muda.
 *
 * @param {any} cliente @param {{ origem: string, cartaoAutomatico: boolean }} valores
 */
export function efeitoDaMudanca(cliente, valores) {
  const antes = valoresDaCobranca(cliente);
  const depois = corpoDaCobranca(valores);

  if (antes.origem !== depois.origem) {
    return depois.origem === ASAAS
      ? 'Ao salvar, o cliente recebe por e-mail o link do que está em aberto. As próximas cobranças vão antes do vencimento.'
      : 'Ao salvar, os links em aberto deixam de valer e o cartão guardado é esquecido. Os pagamentos voltam a ser registrados à mão.';
  }

  if (antes.cartaoAutomatico === depois.cartaoAutomatico) {
    return null;
  }

  return depois.cartaoAutomatico
    ? 'Começa depois do próximo pagamento com cartão, feito pelo cliente na página do Asaas.'
    : 'O cartão guardado é esquecido. O cliente volta a pagar pelo link.';
}

// ─── Cobrança ───────────────────────────────────────────────────────────────

/** No boleto, o Asaas não tem para onde devolver. */
export const devolveNaHora = (forma) => ['pix', 'cartao'].includes(forma);

/** O reembolso desta cobrança sai de verdade, pelo Asaas. @param {any} cobranca */
export const reembolsaPeloAsaas = ({ asaas, pagamento }) =>
  Boolean(asaas) && devolveNaHora(pagamento?.forma);

const CRIANDO = 'criando';
const ABERTA = 'aberta';

/**
 * O que dizer da cobrança no Asaas, do mais grave ao mais simples.
 *
 * @param {any} asaas o campo da cobrança
 * @returns {{ chave: string, texto: string, grave: boolean }[]}
 */
export function avisosNoAsaas(asaas) {
  const { estado, falha, cartaoRecusado, contestadaEm, reembolsoPedidoCentavos } = asaas;

  return [
    contestadaEm && {
      chave: 'contestada',
      texto: `Contestada em ${formatarDia(contestadaEm)}. Responda no painel do Asaas.`,
      grave: true,
    },
    falha && {
      chave: 'falha',
      texto: `${estado === ABERTA ? 'O Asaas não aceitou uma mudança' : 'Não foi enviada ao Asaas'}: ${falha}`,
      grave: true,
    },
    cartaoRecusado && {
      chave: 'cartao',
      texto: `Cartão recusado: ${cartaoRecusado}`,
      grave: true,
    },
    estado === CRIANDO &&
      !falha && { chave: 'enviando', texto: 'Enviando ao Asaas.', grave: false },
    reembolsoPedidoCentavos > 0 && {
      chave: 'reembolso',
      texto: `Reembolso de ${textoDeCentavos(reembolsoPedidoCentavos)} em andamento.`,
      grave: false,
    },
  ].filter(Boolean);
}

/** @param {any} asaas */
export const linkDaCobranca = ({ estado, link }) => (estado === ABERTA && link ? link : null);

// ─── Pago fora da cobrança ──────────────────────────────────────────────────

/** @param {any} pagamento de `pagamentosForaDaCobranca` */
export function descreverForaDaCobranca({ sobra, valorCentavos, pagoEm, forma, vencimento }) {
  const pago = `${textoDeCentavos(valorCentavos)} em ${formatarDia(pagoEm)} · ${rotuloDaForma(forma)}`;

  return sobra
    ? {
        titulo: 'O cliente pagou sem haver o que pagar.',
        detalhe: `${pago}. Confira e devolva.`,
      }
    : {
        titulo: `A cobrança de ${formatarDia(vencimento)} já foi paga.`,
        detalhe: `${pago}. A baixa sai sozinha no dia. Até lá, não dá para trocar o plano, mudar o cupom, pausar nem cancelar no fim do período.`,
      };
}

/** A pergunta antes de devolver, e o aviso depois. @param {any} pagamento */
export function textosDaDevolucao({ valorCentavos, forma }) {
  const valor = textoDeCentavos(valorCentavos);

  return devolveNaHora(forma)
    ? {
        titulo: `Devolver ${valor}?`,
        texto: `O valor será devolvido ao cliente agora, pelo Asaas (${rotuloDaForma(forma)}). Não pode ser desfeito.`,
        confirmar: `Devolver ${valor}`,
        aviso: 'Devolução pedida ao Asaas.',
      }
    : {
        titulo: `Registrar a devolução de ${valor}?`,
        texto: `Foi pago em ${rotuloDaForma(forma)}, e o Asaas não devolve. Aqui só fica registrado: devolva o valor por fora.`,
        confirmar: 'Registrar devolução',
        aviso: 'Devolução registrada. Devolva o valor ao cliente por fora.',
      };
}
