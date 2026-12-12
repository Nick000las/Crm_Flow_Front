/**
 * @file Textos da rejeição com motivo e da taxa de aprovação por ação (S2-A15): linguagem do dono,
 * sem termos técnicos, com mensagens de erro que dizem o que fazer.
 */
export const TEXTOS_APROVACOES = Object.freeze({
  // Sugestões do bot na conversa
  painelTitulo: 'O bot sugeriu uma ação',
  painelTituloVarias: (total) => `O bot sugeriu ${total} ações`,
  painelAjuda: 'Nada acontece até você aprovar. Se rejeitar, diga o motivo: isso ajuda a acertar.',
  aprovar: 'Aprovar',
  aprovando: 'Aprovando…',
  rejeitar: 'Rejeitar',
  rejeitarAcao: (nome) => `Rejeitar a sugestão: ${nome}`,
  aprovarAcao: (nome) => `Aprovar a sugestão: ${nome}`,
  somenteLeitura: 'Só o proprietário e a equipe de atendimento decidem as sugestões.',
  aprovadaAviso: (nome) => `Ação aprovada: ${nome}.`,
  rejeitadaAviso: (nome) => `Sugestão rejeitada: ${nome}.`,
  ficouSemEfeito: (nome) => `A ação foi aprovada, mas não pôde ser feita: ${nome}.`,
  jaDecidida: 'Outra pessoa já decidiu esta sugestão. A lista foi atualizada.',
  erroDecidir: 'Não foi possível registrar sua decisão. Tente de novo.',
  erroCarregarSugestoes: 'Não foi possível carregar as sugestões do bot.',

  // Formulário de rejeição
  motivoTitulo: 'Por que você está rejeitando?',
  motivoAjuda: 'Escolha o motivo mais próximo. O texto é opcional.',
  motivoObrigatorio: 'Escolha um motivo para rejeitar.',
  textoRotulo: 'Quer explicar melhor? (opcional)',
  textoAjuda: (restantes) => `${restantes} caracteres restantes`,
  textoLongo: (limite) => `Escreva até ${limite} caracteres.`,
  textoPlaceholder: 'Em poucas palavras',
  textoSensivel: 'Não escreva dados pessoais do cliente, como CPF ou telefone.',
  confirmarRejeicao: 'Confirmar rejeição',
  rejeitando: 'Rejeitando…',
  cancelar: 'Cancelar',

  // Taxa por ação (tela de Autonomia)
  taxaTitulo: 'Acerto do bot nesta ação',
  taxaJanela: (dias) => `Últimos ${dias} dias`,
  taxaSemDados: (dias) => `Ainda sem sugestões nos últimos ${dias} dias.`,
  taxaResumo: (percentual, aprovadas, sugeridas) =>
    `${percentual} aprovadas sem edição (${aprovadas} de ${sugeridas} sugestões)`,
  taxaRejeitadas: (rejeitadas) => (rejeitadas === 1 ? '1 rejeitada' : `${rejeitadas} rejeitadas`),
  taxaSemDecisao: (total) => (total === 1 ? '1 ainda sem decisão' : `${total} ainda sem decisão`),
  taxaMotivoComum: (motivo) => `Motivo mais comum: ${motivo}`,
  leitura: Object.freeze({
    poucos: (minimo) =>
      `Ainda são poucas sugestões para decidir. Espere pelo menos ${minimo} para mudar o nível.`,
    boa: 'O bot está acertando. Se quiser, já pode mudar esta ação para "Faz sozinho".',
    media: 'O bot acerta parte das vezes. Vale ver os motivos antes de liberar mais autonomia.',
    baixa: 'O bot ainda erra bastante aqui. Mantenha pedindo a sua aprovação.',
  }),
  taxaErro: 'Não foi possível carregar o acerto do bot por ação.',
  semMotivo: 'Sem motivo informado',
});
