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
  /** Quem responde (S2-AJ04): campo próprio, separado da etapa do funil. */
  quemResponde: Object.freeze({
    rotulo: 'Quem responde:',
    quem: Object.freeze({ bot: 'o bot', humano: 'a equipe', ninguem: 'ninguém' }),
    motivos: Object.freeze({
      conversa_resolvida: 'a conversa está encerrada',
      pausa_manual: 'uma pessoa pausou o bot nesta conversa',
      bot_desativado_na_conversa: 'o bot está desativado nesta conversa',
      humano_na_conversa: 'uma pessoa da equipe já respondeu nesta conversa',
      aguardando_humano: 'a conversa foi passada para a equipe',
      etapa_parar_bot: 'o negócio entrou numa etapa do funil que para o bot',
      janela_fechada: 'passaram 24 horas da última mensagem do cliente',
      ia_desligada: 'o bot não está liberado para a empresa',
      bot_desligado: 'o bot está desligado',
      pausado_por_loop: 'o bot parou por mensagens repetidas',
      observacao: 'modo observação: o bot só registra o que responderia',
      bot_em_sombra: 'ele escreve e a equipe aprova antes de sair',
      bot_ativo: 'ele responde sozinho',
    }),
  }),
});
