/**
 * @file Textos da moderação da conversa (S2-G08): bloquear o contato e marcar mensagem ofensiva.
 */
export const TEXTOS_MODERACAO = Object.freeze({
  selo: 'Contato bloqueado',
  seloAjuda: (quem, quando) =>
    [quem && `por ${quem}`, quando && `em ${quando}`].filter(Boolean).join(' ') ||
    'O bot e as automações não escrevem para este contato.',
  bloquear: 'Bloquear contato',
  desbloquear: 'Desbloquear contato',
  bloquearTitulo: 'Bloquear este contato?',
  bloquearCorpo:
    'Bloqueado, o bot, as automações e os lembretes deixam de escrever para este contato. A equipe segue atendendo à mão, e as mensagens dele continuam chegando. Você pode desbloquear quando quiser.',
  desbloquearTitulo: 'Desbloquear este contato?',
  desbloquearCorpo:
    'O bot e as automações voltam a poder escrever para este contato, conforme as regras de cada conversa.',
  quemQuando: (quem, quando) => `Bloqueado ${quem ? `por ${quem} ` : ''}em ${quando}.`,
  confirmarBloquear: 'Bloquear',
  bloqueando: 'Bloqueando…',
  confirmarDesbloquear: 'Desbloquear',
  desbloqueando: 'Desbloqueando…',
  cancelar: 'Cancelar',
  salvando: 'Salvando…',
  erroBloqueio: 'Não foi possível alterar o bloqueio do contato.',
  carregandoBloqueio: 'Verificando o bloqueio do contato…',
  marcarOfensiva: 'Marcar como ofensiva',
  desmarcarOfensiva: 'Desmarcar',
  maisAcoes: 'Mais ações da mensagem',
  avisoOfensiva: 'Marcada como ofensiva',
  erroOfensiva: 'Não foi possível alterar a marca da mensagem.',
});
