/**
 * @file Helper puro para identificar autoria do Assistente (`papel === 'BOT'`) no histórico e
 * nas atividades do CRM.
 */
import { ROLES } from '../../../lib/roles.js';

/**
 * Autoria no histórico e nas atividades (B2): o Assistente é o autor com
 * `papel: 'BOT'`. Decide pelo papel, nunca pelo nome: um usuário real
 * chamado "Assistente" não é o bot. `autor: null` = sistema ou removido.
 *
 * @param {{ papel?: string } | null | undefined} autor
 */
export function ehAssistente(autor) {
  return autor?.papel === ROLES.BOT;
}
