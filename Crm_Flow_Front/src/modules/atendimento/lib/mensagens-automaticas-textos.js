/**
 * @file Catálogo de textos das mensagens automáticas, das telas Jeito de conversar e Horário (S1-C09).
 */
export const TEXTOS_MENSAGENS_AUTOMATICAS = Object.freeze({
  titulo: 'Mensagens automáticas',
  descricao: 'Deixe vazio para não enviar. As boas-vindas entram na resposta que a equipe aprova.',
  foraDoHorarioTitulo: 'Mensagem de fora do horário',
  foraDoHorarioDescricao:
    'O bot avisa que a equipe volta depois. Deixe vazio para não enviar. Entra na resposta que a equipe aprova.',
  campos: Object.freeze({
    boasVindas: Object.freeze({
      rotulo: 'Boas-vindas',
      ajuda: 'Vai junto da primeira resposta da conversa.',
    }),
    foraDoHorario: Object.freeze({
      rotulo: 'Fora do horário',
      ajuda: 'O bot acrescenta sozinho o dia e a hora em que a equipe volta.',
    }),
    inatividade: Object.freeze({
      rotulo: 'Encerramento por inatividade',
      ajuda: 'Enviada antes de encerrar a conversa em que o cliente parou de responder.',
    }),
  }),
  horas: 'Encerrar depois de quantas horas sem resposta',
  ajudaHoras: (minimo, maximo) => `De ${minimo} a ${maximo} horas.`,
  contador: (usados, limite) => `${usados} de ${limite} caracteres`,
  salvo: 'Mensagens salvas.',
  carregando: 'Carregando as mensagens automáticas…',
  erroLongo: (limite) => `Use até ${limite} caracteres.`,
  erroHtml: 'Use só texto, sem HTML.',
  erroHoras: (minimo, maximo) => `Use de ${minimo} a ${maximo} horas inteiras.`,
  erroSemHoras: 'Informe depois de quantas horas encerrar.',
  erroSemTexto: 'Escreva a mensagem de encerramento.',
});
