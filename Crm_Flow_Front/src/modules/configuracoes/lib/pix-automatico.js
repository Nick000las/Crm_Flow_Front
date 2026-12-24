/**
 * @file O Pix Automático da mensalidade em "Minha conta" (M9.3b, `/conta/pix-automatico`): quem vê, o que
 * dizer em cada situação e quando perguntar de novo. Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { ROLES } from '../../../lib/roles.js';
import { formatarData } from '../../admin/lib/pagamentos.js';

export const DISPONIVEL = 'disponivel';
export const AGUARDANDO_PAGAMENTO = 'aguardando_pagamento';

/** Com o QR Code na tela: depois que o cliente paga, a mudança leva alguns segundos. */
const CONFERIR_A_CADA_MS = 5000;

/** O suporte vê; quem autoriza é só o próprio cliente. */
export const podeVerPixAutomatico = (user) => user?.role === ROLES.DONO;

export const podeAtivarPixAutomatico = (user) => podeVerPixAutomatico(user) && !user.impersonacao;

/** @param {{ situacao: string } | undefined} pix @returns {number | false} */
export const intervaloDaConsulta = (pix) =>
  pix?.situacao === AGUARDANDO_PAGAMENTO && CONFERIR_A_CADA_MS;

const HORA = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** @param {string} iso */
export const horaDe = (iso) => HORA.format(new Date(iso));

const mensalidade = ({ valorCentavos, vencimento }) =>
  `a mensalidade de ${textoDeCentavos(valorCentavos)}, com vencimento em ${formatarData(vencimento)},`;

const ENCERRADA_POR = Object.freeze({
  cliente: 'A autorização anterior foi cancelada no aplicativo do banco.',
  banco: 'A autorização anterior não vale mais: o banco não confirmou, ou o QR Code venceu.',
  matiz: 'A autorização anterior foi encerrada pela Matiz.',
});

const SITUACOES = Object.freeze({
  [DISPONIVEL]: ({ cobranca }) => ({
    titulo: 'Pague a mensalidade sem precisar lembrar dela.',
    texto: `Atenção: o QR Code já paga ${mensalidade(cobranca)} e autoriza o débito das próximas.`,
  }),
  indisponivel: () => ({ titulo: 'Disponível quando a próxima mensalidade for emitida.' }),
  [AGUARDANDO_PAGAMENTO]: ({ cobranca, qrCode }) => ({
    titulo: 'Leia o QR Code no aplicativo do seu banco.',
    texto: `Ele paga ${mensalidade(cobranca)} e autoriza o débito das próximas. Vale até ${horaDe(qrCode.expiraEm)}.`,
  }),
  aguardando_banco: () => ({
    titulo: 'Pagamento recebido. Falta o seu banco confirmar a autorização.',
  }),
  ativo: ({ proxima }) => ({
    titulo: proxima
      ? `Ativo. Próximo débito: ${textoDeCentavos(proxima.valorCentavos)} em ${formatarData(proxima.vencimento)}.`
      : 'Ativo. Nenhum débito previsto.',
    texto: 'Para cancelar, use o aplicativo do seu banco.',
  }),
});

/**
 * O que dizer; `null` esconde o cartão (não oferecido, ou uma situação que esta tela não conhece).
 *
 * @param {any} pix a resposta da API
 * @returns {{ titulo: string, texto?: string, anterior: string | null } | null}
 */
export function descreverPixAutomatico(pix) {
  const descrever = Object.hasOwn(SITUACOES, pix?.situacao ?? '') && SITUACOES[pix.situacao];

  return descrever
    ? { ...descrever(pix), anterior: ENCERRADA_POR[pix.encerradaPor] ?? null }
    : null;
}
