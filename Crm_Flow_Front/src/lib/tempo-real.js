/**
 * @file O que os sockets dos módulos têm em comum quando o servidor derruba a conexão (U1): o acesso
 * da pessoa mudou, ou o servidor reiniciou. Puro.
 */

/** O socket.io não reconecta sozinho neste caso: é preciso renovar a sessão e ligar de novo. */
const CAIU_PELO_SERVIDOR = 'io server disconnect';

/** Sem renovar por falha de rede (servidor reiniciando), tenta de novo depois disto. */
export const ESPERA_DA_RENOVACAO_MS = 10_000;

/** Depois disto, só recarregando a página: a sessão não volta. */
export const TENTATIVAS_DE_RENOVACAO = 6;

/** @param {string} motivo o do evento `disconnect` */
export const caiuPeloServidor = (motivo) => motivo === CAIU_PELO_SERVIDOR;
