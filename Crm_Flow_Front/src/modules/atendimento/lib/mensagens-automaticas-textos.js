/**
 * @file Catálogo de textos das mensagens automáticas, na seção Bot das Configurações (S1-C09).
 */
export const TEXTOS_MENSAGENS_AUTOMATICAS = Object.freeze({
  titulo: 'Mensagens automáticas',
  descricao:
    'Textos que o bot envia sozinho. Deixe vazio para desligar. No modo de aprovação, as boas-vindas e o aviso de fora do horário entram no rascunho.',
  campos: Object.freeze({
    boasVindas: Object.freeze({
      rotulo: 'Boas-vindas',
      ajuda: 'Vai junto da primeira resposta da conversa.',
    }),
    foraDoHorario: Object.freeze({
      rotulo: 'Fora do horário',
      ajuda:
        'Usa o horário da seção Horário. A data e a hora de retorno são acrescentadas automaticamente.',
    }),
    inatividade: Object.freeze({
      rotulo: 'Encerramento por inatividade',
      ajuda: 'Enviada antes de encerrar a conversa em que o cliente parou de responder.',
    }),
  }),
  horas: 'Encerrar depois de quantas horas sem resposta',
  ajudaHoras: (minimo, maximo) => `De ${minimo} a ${maximo} horas.`,
  contador: (usados, limite) => `${usados} de ${limite} caracteres`,
  salvar: 'Salvar mensagens',
  descartar: 'Descartar mensagens',
  salvo: 'Mensagens salvas.',
  carregando: 'Carregando as mensagens automáticas…',
  erroLongo: (limite) => `Use até ${limite} caracteres.`,
  erroHtml: 'Use só texto, sem HTML.',
  erroHoras: (minimo, maximo) => `Use de ${minimo} a ${maximo} horas inteiras.`,
  erroSemHoras: 'Informe depois de quantas horas encerrar.',
  erroSemTexto: 'Escreva a mensagem de encerramento.',
});
