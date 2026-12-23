/**
 * @file Textos dos avisos ao atendente (notificação do navegador, som e contador do menu).
 */
export const TEXTOS_AVISOS = Object.freeze({
  grupo: 'Avisos de mensagem nova',
  avisos: 'Avisos',
  ativar: 'Ativar notificações',
  ativas: 'Notificações ativas',
  bloqueadas: 'Notificações bloqueadas no navegador. Libere nas configurações do site.',
  indisponiveis: 'Este navegador não mostra notificações.',
  som: 'Som de aviso',
  contatoSemNome: 'Novo contato',
  mensagemSemTexto: 'Nova mensagem',
  tituloDaNotificacao: (nome) => `${nome} escreveu`,
});
