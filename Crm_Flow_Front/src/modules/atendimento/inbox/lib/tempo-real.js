/**
 * @file Regras puras do tempo real do inbox (C12): quais queries cada aviso do socket invalida e
 * a memória curta que descarta aviso repetido.
 */
import { TIPOS_DE_AVISO } from '../constants.js';
import { inboxKeys } from '../query-keys.js';

/**
 * As queries que um aviso `atendimento:conversa` deixa velhas. O aviso só traz ids: a tela relê
 * pela API, que aplica a visibilidade de novo. A lista sempre muda (ordem, prévia, tiques). As
 * contagens dos filtros (INB-03) mudam quando entra mensagem (conversa nova ou reaberta), quando
 * o responsável ou o bot mudam e quando o transbordo ou o rascunho mudam; o status de entrega não
 * as altera.
 * Invalidar uma query sem tela aberta só a marca como velha: nada é buscado à toa.
 *
 * @param {{ tipo: string, conversaId: string }} aviso
 * @returns {readonly unknown[][]}
 */
export function queriesDoAviso(aviso) {
  const { tipo, conversaId } = aviso;
  const lista = inboxKeys.listas();

  switch (tipo) {
    case TIPOS_DE_AVISO.MENSAGEM:
      // Mensagem recebida também reabre a janela de 24 h (cabeçalho); a resposta de uma pessoa
      // cala o bot (S1-D07).
      return [
        lista,
        inboxKeys.mensagens(conversaId),
        inboxKeys.cabecalho(conversaId),
        inboxKeys.contagens(),
        // Mensagem nova (do cliente ou da equipe) supera o rascunho pendente.
        inboxKeys.rascunho(conversaId),
        inboxKeys.bot(conversaId),
      ];
    case TIPOS_DE_AVISO.STATUS:
      return [lista, inboxKeys.mensagens(conversaId)];
    case TIPOS_DE_AVISO.RASCUNHO:
      return [lista, inboxKeys.rascunho(conversaId), inboxKeys.contagens()];
    case TIPOS_DE_AVISO.AVISO:
      return [];
    default:
      // transbordo, atribuição, conversa (status, modo do bot, pessoa, transcrição) e tipo novo.
      return [lista, inboxKeys.conversa(conversaId), inboxKeys.contagens()];
  }
}

/**
 * Lembra os últimos `limite` ids de aviso. `ehNovo(id)` responde `false` para o repetido e
 * guarda o novo.
 *
 * @param {number} limite
 */
export function criarMemoriaDeAvisos(limite) {
  const vistos = new Set();

  return {
    /** @param {string | undefined} id */
    ehNovo(id) {
      if (!id) {
        return true;
      }

      if (vistos.has(id)) {
        return false;
      }

      vistos.add(id);

      if (vistos.size > limite) {
        vistos.delete(vistos.values().next().value);
      }

      return true;
    },
  };
}
