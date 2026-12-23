/**
 * @file Pagamentos manuais do tenant no painel MASTER (`/admin/tenants/:id/pagamentos`):
 * formas, datas no dia de São Paulo, montagem do corpo do POST e leitura dos 409
 * `DUPLICATE_WARNING` e `RESOURCE_CONFLICT` (M9.4). Puro.
 */
import { centavosDeReais } from '../../../lib/dinheiro.js';

const FUSO_DA_PLATAFORMA = 'America/Sao_Paulo';

export const OBSERVACAO_MAX = 1000;

const FORMA_LABELS = {
  pix: 'Pix',
  boleto: 'Boleto',
  transferencia: 'Transferência',
  cartao: 'Cartão',
  outro: 'Outro',
};

export const FORMAS_PAGAMENTO = Object.keys(FORMA_LABELS);

const STATUS_LABELS = {
  pendente: 'Pendente',
  paga: 'Paga',
  falhou: 'Falhou',
  estornada: 'Estornada',
};

/** @param {string | null | undefined} forma */
export function getFormaLabel(forma) {
  return forma ? (FORMA_LABELS[forma] ?? forma) : '—';
}

/** @param {string | null | undefined} status */
export function getStatusPagamentoLabel(status) {
  return status ? (STATUS_LABELS[status] ?? status) : '—';
}

/**
 * Dia de hoje em São Paulo, `AAAA-MM-DD`: o limite que o backend aplica a `pagoEm`.
 *
 * @param {Date} [agora]
 */
export function hojeEmSaoPaulo(agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO_DA_PLATAFORMA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `2026-12-05` → `05/12/2026`, sem passar por `Date` (nada de deslocar o fuso). */
export function formatarData(data) {
  const partes = DATA_ISO.exec(String(data ?? ''));

  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '—';
}

export const STATUS_ESTORNADA = 'estornada';

/**
 * Só o pagamento manual se desfaz no painel. O de assinatura, que se desfaz na cobrança dela, vem sem
 * a chave `estornadaEm`.
 */
export const podeDesfazerPagamento = (pagamento) =>
  pagamento.status === 'paga' && Object.hasOwn(pagamento, 'estornadaEm');

/** Valores iniciais do formulário de lançamento. @param {string} hoje */
export function valoresIniciaisDoPagamento(hoje) {
  return { reais: '', pagoEm: hoje, vencimento: '', forma: 'pix', observacao: '' };
}

/**
 * Formulário → corpo do `POST /admin/tenants/:id/pagamentos`. Erros com as
 * mesmas chaves que o backend devolve em `error.fields`.
 *
 * @param {{ reais: string, pagoEm: string, vencimento: string, forma: string, observacao: string }} valores
 * @param {string} hoje `AAAA-MM-DD` em São Paulo
 * @returns {{ corpo: Record<string, unknown> } | { erros: Record<string, string> }}
 */
export function pagamentoParaEnvio(valores, hoje) {
  const erros = {};
  const valor = centavosDeReais(valores.reais);

  if ('erro' in valor || valor.valor <= 0) {
    erros.valorCentavos = 'Informe um valor maior que zero, como 199,00.';
  }

  if (!DATA_ISO.test(valores.pagoEm ?? '')) {
    erros.pagoEm = 'Informe a data do pagamento.';
  } else if (valores.pagoEm > hoje) {
    erros.pagoEm = 'A data do pagamento não pode estar no futuro.';
  }

  if (!DATA_ISO.test(valores.vencimento ?? '')) {
    erros.vencimento = 'Informe o vencimento.';
  }

  if (!FORMAS_PAGAMENTO.includes(valores.forma)) {
    erros.forma = 'Escolha a forma de pagamento.';
  }

  const observacao = String(valores.observacao ?? '').trim();

  if (observacao.length > OBSERVACAO_MAX) {
    erros.observacao = `A observação pode ter no máximo ${OBSERVACAO_MAX} caracteres.`;
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    corpo: {
      valorCentavos: /** @type {{ valor: number }} */ (valor).valor,
      pagoEm: valores.pagoEm,
      vencimento: valores.vencimento,
      forma: valores.forma,
      ...(observacao && { observacao }),
    },
  };
}

/** 409 de aviso: há pagamento `paga` com o mesmo vencimento e valor. */
export function ehAvisoDeDuplicidade(erro) {
  return erro?.code === 'DUPLICATE_WARNING';
}

/**
 * Com assinatura viva, só se paga uma cobrança em aberto: as que vieram no 409 `RESOURCE_CONFLICT`.
 *
 * @returns {{ id: string, valorCentavos: number, vencimento: string }[] | null} `null`: não é este erro
 */
export function cobrancasDoErro(erro) {
  const lista = erro?.code === 'RESOURCE_CONFLICT' ? erro.details?.cobrancas : null;

  return Array.isArray(lista) ? lista : null;
}

/** Pagamentos existentes que vieram no 409. Forma inesperada vira lista vazia. */
export function duplicadosDoErro(erro) {
  const lista = erro?.details?.duplicados;

  return Array.isArray(lista) ? lista.filter((item) => typeof item?.id === 'string') : [];
}
