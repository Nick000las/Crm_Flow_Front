/**
 * @file Regras puras dos atalhos de teclado da caixa de entrada (S1-E09): J/K entre conversas,
 * ⌘↵ envia, ⌘E foca a resposta, ⌘/ mostra a lista e A, E e U
 * decidem o rascunho do bot. Sem DOM aqui, para o teste unitário.
 */
import { isComposingKeyEvent } from '../../../../lib/keyboard-shortcuts.js';

/** Lista exibida no diálogo `⌘/`. `Mod` vira ⌘ no Mac e Ctrl no Windows/Linux. */
export const ATALHOS_DO_INBOX = Object.freeze([
  {
    grupo: 'Navegação',
    itens: [
      { id: 'proxima', teclas: ['J'], descricao: 'Próxima conversa' },
      { id: 'anterior', teclas: ['K'], descricao: 'Conversa anterior' },
    ],
  },
  {
    grupo: 'Painel da pessoa',
    itens: [{ id: 'painel', teclas: ['P'], descricao: 'Abrir ou fechar o painel da pessoa' }],
  },
  {
    grupo: 'Resposta',
    itens: [
      { id: 'enviar', teclas: ['Mod', 'Enter'], descricao: 'Enviar resposta' },
      { id: 'focar', teclas: ['Mod', 'E'], descricao: 'Ir para o campo de resposta' },
    ],
  },
  {
    grupo: 'Rascunho do bot',
    itens: [
      { id: 'aprovar', teclas: ['A'], descricao: 'Aprovar o rascunho' },
      { id: 'editar', teclas: ['E'], descricao: 'Editar o rascunho' },
      { id: 'assumir', teclas: ['U'], descricao: 'Assumir a resposta' },
    ],
  },
  {
    grupo: 'Ajuda',
    itens: [{ id: 'lista', teclas: ['Mod', '/'], descricao: 'Mostrar esta lista' }],
  },
]);

/** @param {boolean} mac */
export function rotuloDoModificador(mac) {
  return mac ? '⌘' : 'Ctrl';
}

/** Teclas de um atalho com o modificador do sistema resolvido. @param {string[]} teclas */
export function teclasDoAtalho(teclas, mac) {
  return teclas.map((tecla) => (tecla === 'Mod' ? rotuloDoModificador(mac) : tecla));
}

/**
 * Modificador principal do sistema sem os outros: ⌘ no Mac e Ctrl no resto. Ctrl no Mac fica de
 * fora porque é o atalho de edição de texto do macOS (Ctrl+E vai ao fim da linha).
 *
 * @param {{ metaKey: boolean, ctrlKey: boolean, altKey: boolean, shiftKey: boolean }} event
 * @param {boolean} mac
 */
export function temModificadorPrincipal(event, mac) {
  const principal = mac ? event.metaKey : event.ctrlKey;
  const outro = mac ? event.ctrlKey : event.metaKey;

  return Boolean(principal) && !outro && !event.altKey && !event.shiftKey;
}

/**
 * Regra de "pode disparar" para tecla simples (J/K): só sem modificador, sem repetição, sem
 * composição de teclado, fora de campo de texto e sem diálogo ou menu aberto.
 *
 * @param {{
 *   event: { metaKey: boolean, ctrlKey: boolean, altKey: boolean, shiftKey: boolean,
 *     repeat: boolean, defaultPrevented: boolean, isComposing?: boolean, keyCode?: number },
 *   alvoEditavel: boolean,
 *   sobreposicaoAberta: boolean,
 * }} entrada
 */
export function podeDispararAtalhoSimples({ event, alvoEditavel, sobreposicaoAberta }) {
  if (event.defaultPrevented || event.repeat || isComposingKeyEvent(event)) {
    return false;
  }

  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
    return false;
  }

  return !alvoEditavel && !sobreposicaoAberta;
}

/**
 * Conversa da lista que J (`+1`) ou K (`-1`) alcança. Para na primeira e na última, sem dar a
 * volta. Sem conversa aberta, qualquer direção leva à primeira.
 *
 * @param {string[]} ids  ids na ordem da lista
 * @param {string | null | undefined} atualId
 * @param {1 | -1} direcao
 * @returns {string | null}
 */
export function conversaVizinha(ids, atualId, direcao) {
  if (ids.length === 0) {
    return null;
  }

  const indice = ids.indexOf(atualId);

  if (indice === -1) {
    return ids[0];
  }

  const alvo = Math.min(Math.max(indice + direcao, 0), ids.length - 1);

  return ids[alvo];
}
