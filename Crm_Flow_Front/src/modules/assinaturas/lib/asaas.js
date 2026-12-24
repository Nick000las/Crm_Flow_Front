/**
 * @file Cobrança pelo Asaas (M9.3 e M9.3b): como cada cliente é cobrado, a situação de uma cobrança lá e o
 * que o cliente pagou fora do lugar. O cartão é digitado na página do Asaas, nunca aqui. Puro.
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

/** O cliente autorizou, e o banco dele confirmou. @param {any} cliente */
export const temPixAutomaticoAtivo = (cliente) =>
  cliente?.cobranca?.pixAutomatico?.autorizacao?.estado === 'ativa';

/** Como a cobrança chega a este cliente. @param {any} cliente */
export function textoDoEnvio(cliente) {
  if (!pagaPeloAsaas(cliente)) {
    return 'Este cliente é cobrado à mão: a cobrança não é enviada por aqui. Quando ele pagar, registre o pagamento na cobrança.';
  }

  return temPixAutomaticoAtivo(cliente)
    ? 'A mensalidade é debitada sozinha no vencimento, pelo Pix Automático. A baixa também aparece sozinha.'
    : 'O cliente recebe a cobrança por e-mail, com o link do Asaas. Quando ele pagar, a baixa aparece sozinha.';
}

// ─── Cliente ────────────────────────────────────────────────────────────────

/** @param {any} cliente */
export const valoresDaCobranca = ({ cobranca }) => ({
  origem: cobranca?.origem ?? MANUAL,
  cartaoAutomatico: cobranca?.cartaoAutomatico === true,
  pixAutomatico: cobranca?.pixAutomatico?.oferecido === true,
});

/** Sempre todos: sem `cartaoAutomatico`, a API desliga o cartão. Os dois só valem no Asaas. */
export const corpoDaCobranca = ({ origem, cartaoAutomatico, pixAutomatico }) => ({
  origem,
  cartaoAutomatico: origem === ASAAS && cartaoAutomatico,
  pixAutomatico: origem === ASAAS && pixAutomatico,
});

const CANCELADO_POR = Object.freeze({
  cliente: 'Cancelado pelo cliente, no banco',
  banco: 'Cancelado pelo banco',
  matiz: 'Encerrado pela Matiz',
});

const AUTORIZACOES = Object.freeze({
  criando: () => 'Esperando o cliente',
  criada: () => 'Esperando o cliente',
  ativa: ({ ativadaEm }) => `Ativo desde ${new Date(ativadaEm).toLocaleDateString('pt-BR')}`,
  recusada: () => 'O banco não confirmou a autorização',
  cancelada: ({ encerradaPor }) => CANCELADO_POR[encerradaPor] ?? 'Cancelado',
  expirada: () => 'O prazo venceu sem a autorização',
});

/** A oferta e a autorização do cliente. @param {any} cobranca */
export function textoDoPixAutomatico({ pixAutomatico }) {
  const { oferecido, autorizacao } = pixAutomatico ?? {};

  if (!oferecido) {
    // O Asaas pode não ter deixado cancelar ainda: o sistema tenta de novo sozinho.
    return autorizacao?.estado === 'ativa' ? 'Desligado. Cancelando a autorização' : 'Desligado';
  }

  return autorizacao
    ? (AUTORIZACOES[autorizacao.estado]?.(autorizacao) ?? autorizacao.estado)
    : 'Oferecido. O cliente ainda não autorizou';
}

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
    ['Pix Automático', textoDoPixAutomatico(cobranca)],
  ].filter(Boolean);
}

/**
 * O que a mudança faz, antes de confirmar; `null` se nada muda.
 *
 * @param {any} cliente @param {ReturnType<typeof valoresDaCobranca>} valores
 */
export function efeitoDaMudanca(cliente, valores) {
  const antes = valoresDaCobranca(cliente);
  const depois = corpoDaCobranca(valores);

  if (antes.origem !== depois.origem && depois.origem !== ASAAS) {
    return 'Ao salvar, os links em aberto deixam de valer e o cartão guardado é esquecido. Os pagamentos voltam a ser registrados à mão.';
  }

  const efeitos = [
    antes.origem !== depois.origem
      ? 'Ao salvar, o cliente recebe por e-mail o link do que está em aberto. As próximas cobranças vão antes do vencimento.'
      : antes.cartaoAutomatico !== depois.cartaoAutomatico &&
        (depois.cartaoAutomatico
          ? 'O cartão começa depois do próximo pagamento com cartão, feito pelo cliente na página do Asaas.'
          : 'O cartão guardado é esquecido.'),
    antes.pixAutomatico !== depois.pixAutomatico &&
      (depois.pixAutomatico
        ? 'O cliente é convidado por e-mail quando houver mensalidade a pagar, e autoriza em Minha conta.'
        : 'O cliente deixa de ver o Pix Automático em Minha conta.'),
  ];

  return efeitos.filter(Boolean).join(' ') || null;
}

/** A segunda pergunta, só quando a mudança cancela débitos. @param {any} cliente @param {ReturnType<typeof corpoDaCobranca>} corpo */
export const conferirCobranca = (cliente, { pixAutomatico }) =>
  temPixAutomaticoAtivo(cliente) &&
  !pixAutomatico && {
    titulo: 'Desligar o Pix Automático deste cliente?',
    texto:
      'A autorização dele está ativa: ela e os débitos marcados serão cancelados. Para voltar, o cliente precisa autorizar de novo no banco.',
    confirmar: 'Desligar o Pix Automático',
  };

// ─── Cobrança ───────────────────────────────────────────────────────────────

/** No boleto, o Asaas não tem para onde devolver. */
export const devolveNaHora = (forma) => ['pix', 'cartao'].includes(forma);

/** O reembolso desta cobrança sai de verdade, pelo Asaas. @param {any} cobranca */
export const reembolsaPeloAsaas = ({ asaas, pagamento }) =>
  Boolean(asaas) && devolveNaHora(pagamento?.forma);

const CRIANDO = 'criando';
const ABERTA = 'aberta';

/** Depois do vencimento, até desistir e mandar o link comum. */
const TENTATIVAS_DO_DEBITO = 3;

const DEBITOS = Object.freeze({
  agendado: ({ em, tentativas }) =>
    tentativas > 0
      ? `Nova tentativa ${tentativas} de ${TENTATIVAS_DO_DEBITO}, em ${formatarDia(em)}.`
      : `Débito em ${formatarDia(em)}, pelo Pix Automático.`,
  recusado: () => 'O banco não debitou. A nova tentativa será marcada sozinha.',
  falhou: () => 'Débito não realizado. O link comum está sendo gerado.',
});

/** @param {{ estado: string, em: string, tentativas: number, motivo: string | null } | null | undefined} debito */
function avisoDoDebito(debito) {
  const descrever = DEBITOS[debito?.estado];

  return (
    descrever && {
      chave: 'debito',
      texto: descrever(debito),
      detalhe: debito.motivo ? `Código do banco: ${debito.motivo}` : null,
      grave: debito.estado !== 'agendado',
    }
  );
}

/**
 * O que dizer da cobrança no Asaas, do mais grave ao mais simples.
 *
 * @param {any} asaas o campo da cobrança
 * @returns {{ chave: string, texto: string, detalhe?: string | null, grave: boolean }[]}
 */
export function avisosNoAsaas(asaas) {
  const { estado, falha, cartaoRecusado, contestadaEm, reembolsoPedidoCentavos, debito } = asaas;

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
    avisoDoDebito(debito),
    estado === CRIANDO &&
      !falha && { chave: 'enviando', texto: 'Enviando ao Asaas.', grave: false },
    reembolsoPedidoCentavos > 0 && {
      chave: 'reembolso',
      texto: `Reembolso de ${textoDeCentavos(reembolsoPedidoCentavos)} em andamento.`,
      grave: false,
    },
  ].filter(Boolean);
}

/** Com débito marcado vem `null`, e não é falha. @param {any} asaas */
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
