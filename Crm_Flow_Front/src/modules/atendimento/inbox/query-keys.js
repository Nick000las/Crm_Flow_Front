/**
 * @file Query keys da caixa de entrada, sob o prefixo `atendimentoKeys.inbox()`: invalidar o
 * prefixo relê lista, conversas e mensagens de uma vez (volta do tempo real).
 */
import { atendimentoKeys } from '../query-keys.js';

export const inboxKeys = {
  all: () => atendimentoKeys.inbox(),
  /** Todas as listas, de qualquer recorte. */
  listas: () => [...atendimentoKeys.inbox(), 'conversas'],
  lista: (escopo) => [...atendimentoKeys.inbox(), 'conversas', escopo],
  /** Tudo de uma conversa: cabeçalho, mensagens e (Bloco D) rascunho. */
  conversa: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId],
  cabecalho: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'cabecalho'],
  mensagens: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'mensagens'],
  /** Reservada ao painel do rascunho (S1-D01-front). */
  rascunho: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'rascunho'],
};
