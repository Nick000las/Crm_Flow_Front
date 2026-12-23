/**
 * @file Regras puras dos avisos ao atendente (S1-E10): quando notificar, o trecho mostrado e a
 * contagem de conversas com mensagem não lida.
 */
import { LIMITE_DO_TRECHO, MAXIMO_DO_CONTADOR, VISTAS_LEMBRADAS } from '../avisos-constants.js';
import { DIRECOES, STATUS_DA_CONVERSA, TIPOS_DE_AVISO } from '../constants.js';

/**
 * Trecho curto e em uma linha. Vazio vira `null` (a notificação usa um texto genérico).
 *
 * @param {string | null | undefined} resumo
 * @param {number} [limite]
 * @returns {string | null}
 */
export function trechoDaMensagem(resumo, limite = LIMITE_DO_TRECHO) {
  const texto = (resumo ?? '').replace(/\s+/g, ' ').trim();

  if (!texto) {
    return null;
  }

  return texto.length > limite ? `${texto.slice(0, limite - 1).trimEnd()}…` : texto;
}

/**
 * A conversa é do atendente ou está sem dono (as que ele deve atender).
 *
 * @param {{ responsavel?: { id: string } | null }} conversa
 * @param {string | undefined} usuarioId
 */
export function ehDoAtendenteOuSemDono(conversa, usuarioId) {
  return !conversa.responsavel || conversa.responsavel.id === usuarioId;
}

/**
 * Notifica quando chega mensagem de cliente numa conversa do atendente ou sem dono, e a aba
 * está fora de foco ou a conversa não é a aberta. Mensagem de saída (atendente, bot, sistema)
 * nunca notifica. `conversa` é o cabeçalho relido depois do aviso (que só traz ids): a mensagem
 * avisada tem de ser a última, senão um aviso posterior cuida dela.
 *
 * @param {{
 *   aviso: { tipo: string, conversaId: string, mensagemId?: string },
 *   conversa: import('../api/inbox.api').Conversa | null | undefined,
 *   usuarioId: string | undefined,
 *   abaEmFoco: boolean,
 *   conversaAbertaId: string | null,
 * }} contexto
 */
export function deveNotificar({ aviso, conversa, usuarioId, abaEmFoco, conversaAbertaId }) {
  if (aviso.tipo !== TIPOS_DE_AVISO.MENSAGEM || !conversa) {
    return false;
  }

  const ultima = conversa.ultimaMensagem;

  if (!ultima || ultima.direcao !== DIRECOES.ENTRADA) {
    return false;
  }

  if (aviso.mensagemId && aviso.mensagemId !== ultima.id) {
    return false;
  }

  if (!ehDoAtendenteOuSemDono(conversa, usuarioId)) {
    return false;
  }

  return !abaEmFoco || conversaAbertaId !== conversa.id;
}

/**
 * Conversas com mensagem não lida: a última é do cliente, a conversa não está resolvida e o
 * atendente ainda não viu essa mensagem. `vistas` guarda, por conversa, o id da última mensagem
 * vista.
 *
 * @param {import('../api/inbox.api').Conversa[]} conversas
 * @param {Record<string, string>} vistas
 */
export function contarNaoLidas(conversas, vistas) {
  return conversas.filter((conversa) => ehNaoLida(conversa, vistas)).length;
}

/**
 * A mesma regra do contador, para a linha da lista.
 *
 * @param {import('../api/inbox.api').Conversa} conversa
 * @param {Record<string, string>} vistas
 */
export function ehNaoLida(conversa, vistas) {
  const ultima = conversa.ultimaMensagem;

  return (
    ultima?.direcao === DIRECOES.ENTRADA &&
    conversa.status !== STATUS_DA_CONVERSA.RESOLVIDA &&
    vistas[conversa.id] !== ultima.id
  );
}

/**
 * "3", "99+" ou vazio. `maisPaginas` avisa que a contagem cobre só o que já foi carregado.
 *
 * @param {number} total
 * @param {boolean} [maisPaginas]
 */
export function textoDoContador(total, maisPaginas = false) {
  if (!Number.isInteger(total) || total <= 0) {
    return '';
  }

  return total > MAXIMO_DO_CONTADOR || maisPaginas
    ? `${Math.min(total, MAXIMO_DO_CONTADOR)}+`
    : String(total);
}

/**
 * Rótulo para leitor de tela.
 *
 * @param {number} total
 * @param {boolean} [maisPaginas]
 */
export function rotuloDoContador(total, maisPaginas = false) {
  if (!Number.isInteger(total) || total <= 0) {
    return '';
  }

  const quantidade = textoDoContador(total, maisPaginas);
  const plural = total === 1 && !maisPaginas ? 'conversa não lida' : 'conversas não lidas';

  return `${quantidade} ${plural}`;
}

/**
 * Registra a mensagem vista, mantendo só as `VISTAS_LEMBRADAS` mais recentes.
 *
 * @param {Record<string, string>} vistas
 * @param {string} conversaId
 * @param {string} mensagemId
 * @returns {Record<string, string>} o mesmo objeto se nada mudou
 */
export function registrarVista(vistas, conversaId, mensagemId) {
  if (vistas[conversaId] === mensagemId) {
    return vistas;
  }

  // Apagar antes de gravar leva a conversa para o fim: o corte descarta as mais antigas.
  const copia = { ...vistas };

  delete copia[conversaId];

  const entradas = Object.entries({ ...copia, [conversaId]: mensagemId });

  return Object.fromEntries(entradas.slice(-VISTAS_LEMBRADAS));
}
