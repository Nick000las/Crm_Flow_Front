/**
 * @file Textos do bot na conversa (S1-D07): o estado na faixa acima das mensagens e as ações
 * "Devolver ao bot" e "Pausar bot".
 */
export const TEXTOS_BOT_NA_CONVERSA = Object.freeze({
  regiao: 'Bot nesta conversa',
  ativo: Object.freeze({
    shadow: 'Bot ativo: redige rascunhos para a equipe aprovar',
    autopilot: 'Bot ativo: responde sozinho',
  }),
  motivos: Object.freeze({
    humano_na_conversa: 'Bot calado: uma pessoa respondeu nesta conversa',
    aguardando_humano: 'Bot calado: a conversa aguarda uma pessoa da equipe',
    pausado_por_loop: 'Bot calado: mensagens repetidas (proteção contra loop)',
    desativado: 'Bot desativado nesta conversa',
  }),
  pausadoAte: 'Bot pausado até',
  por: 'por',
  devolver: 'Devolver ao bot',
  devolvendo: 'Devolvendo…',
  pausar: 'Pausar bot',
  mudarPausa: 'Mudar pausa',
  pausando: 'Pausando…',
  prazosDaPausa: 'Pausar o bot por',
  devolvido: 'Conversa devolvida ao bot. Ele responde a próxima mensagem do cliente.',
  pausado: 'Bot pausado nesta conversa.',
  erroDevolver: 'Não foi possível devolver a conversa ao bot.',
  erroPausar: 'Não foi possível pausar o bot.',
});
