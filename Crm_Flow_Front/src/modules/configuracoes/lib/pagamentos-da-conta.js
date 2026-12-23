/**
 * @file Os pagamentos da conta em "Minha conta" (`GET /conta/pagamentos`): quem vê. Puro.
 */
import { ROLES } from '../../../lib/roles.js';

/** A API só atende o DONO; na sessão de suporte, o financeiro do cliente fica de fora. */
export const podeVerPagamentosDaConta = (user) => user?.role === ROLES.DONO && !user?.impersonacao;

/** Quantos aparecem antes de "Ver todos". */
export const PAGAMENTOS_A_VISTA = 5;
