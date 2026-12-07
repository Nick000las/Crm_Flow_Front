/**
 * @file Constantes dos avisos ao atendente (S1-E10): contador, notificação do navegador e som.
 */

/** Chave (por usuário) da memória local de "já vi" a última mensagem de cada conversa. */
export const CHAVE_DAS_VISTAS = 'flow-crm:inbox-vistas:';

/** Preferência local do som (desligado por padrão). */
export const CHAVE_DO_SOM = 'flow-crm:inbox-som';

/** Quantas conversas a memória de "vistas" guarda. */
export const VISTAS_LEMBRADAS = 200;

/** Quantas mensagens já avisadas a tela lembra, para não avisar duas vezes. */
export const MENSAGENS_AVISADAS_LEMBRADAS = 200;

/** Tamanho máximo do trecho da mensagem na notificação (sem dado além do necessário). */
export const LIMITE_DO_TRECHO = 80;

/** Acima disso o contador mostra "99+". */
export const MAXIMO_DO_CONTADOR = 99;

/** Estados de `Notification.permission` e o `indisponivel` (navegador sem a API). */
export const PERMISSOES = Object.freeze({
  PADRAO: 'default',
  CONCEDIDA: 'granted',
  NEGADA: 'denied',
  INDISPONIVEL: 'indisponivel',
});
