/**
 * @file Regras puras das notificações in-app emitidas pelo módulo Kanban: tipos conhecidos e
 * resolução do destino no quadro/card.
 */

export const TIPO_KANBAN_CARD_ATRIBUIDO = 'kanban.card_atribuido';
export const TIPO_KANBAN_CARD_MOVIDO = 'kanban.card_movido';
export const TIPO_KANBAN_CARD_BLOQUEADO = 'kanban.card_bloqueado';
export const TIPO_KANBAN_COMENTARIO = 'kanban.comentario';
export const TIPO_KANBAN_MENCAO = 'kanban.mencao';
export const TIPO_KANBAN_PRAZO_HOJE = 'kanban.prazo_hoje';
export const TIPO_KANBAN_PROXIMA_ACAO = 'kanban.proxima_acao';

/**
 * Rota interna para uma notificação do Kanban (`/kanban?quadro=:boardId&card=:cardId`).
 *
 * @param {{ boardId?: unknown, cardId?: unknown } | null | undefined} dados
 * @returns {string | null}
 */
export function destinoKanban(dados) {
  const boardId = typeof dados?.boardId === 'string' && dados.boardId.trim() ? dados.boardId : null;

  if (!boardId) {
    return null;
  }

  const params = new URLSearchParams();

  params.set('quadro', boardId);

  if (typeof dados.cardId === 'string' && dados.cardId.trim()) {
    params.set('card', dados.cardId);
  }

  return `/kanban?${params.toString()}`;
}
