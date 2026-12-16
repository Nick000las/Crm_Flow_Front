/**
 * @file Textos da pesquisa de satisfação após o atendimento (S2-F04): a seção de Configurações do
 * Atendimento (ligar, texto da pergunta e o resumo do período) e a linha do painel da conversa.
 */
export const TEXTOS_PESQUISA = Object.freeze({
  carregando: 'Carregando a pesquisa de satisfação…',
  erroCarregarTitulo: 'Não foi possível carregar a pesquisa de satisfação',
  soDono: 'Só o dono da conta configura a pesquisa de satisfação.',
  descricao:
    'Quando uma conversa é encerrada, o cliente recebe uma pergunta curta para dar uma nota de 1 a 5 ao atendimento. A resposta com o número não chega ao bot e não cria pessoa nem negócio.',
  chave: 'Enviar a pesquisa ao encerrar a conversa',
  ligada: 'Ligada: cada conversa encerrada recebe a pergunta uma vez.',
  desligada: 'Desligada: nenhuma pergunta é enviada.',
  textoRotulo: 'Pergunta enviada ao cliente',
  textoAjuda: (minimo, maximo) =>
    `De ${minimo} a ${maximo} caracteres. Peça só o número de 1 a 5, para o cliente responder com um toque.`,
  textoCurto: (minimo) => `Escreva a pergunta com ao menos ${minimo} caracteres.`,
  textoLongo: (maximo) => `Use no máximo ${maximo} caracteres.`,
  contador: (usados, maximo) => `${usados} de ${maximo}`,
  regras: [
    'Só sai dentro da janela de 24 horas do WhatsApp. Conversa encerrada fora dela não recebe a pergunta.',
    'Vale a resposta que for só o número (ou "nota 4") em até 24 horas. Qualquer outra mensagem segue para o atendimento normal.',
    'Só a nota é guardada, nunca o texto do cliente.',
  ],
  salvar: 'Salvar',
  salvando: 'Salvando…',
  descartar: 'Descartar',
  salvo: 'Pesquisa de satisfação salva.',
  conflito: 'Alguém salvou antes de você. Recarregue a página para ver a versão atual.',
  resumoTitulo: 'Resultado',
  periodoRotulo: 'Período',
  periodo: (dias) => `Últimos ${dias} dias`,
  media: 'Média',
  respondidas: 'Respostas',
  enviadas: 'Perguntas enviadas',
  taxa: (taxa) => (taxa === null ? 'Sem envios no período' : `${taxa}% responderam`),
  semRespostas: 'Nenhuma nota no período.',
  notaRotulo: (nota) => `Nota ${nota}`,
  carregandoResumo: 'Carregando o resultado…',
  painel: {
    titulo: 'Satisfação',
    carregando: 'Carregando a pesquisa…',
    erro: 'Não foi possível carregar a pesquisa',
    nota: (nota) => `Nota ${nota} de 5`,
    semNota: 'Sem nota',
    situacoes: {
      pendente: 'Pergunta sendo enviada',
      aberta: 'Esperando a nota do cliente',
      expirada: 'O cliente não respondeu em 24 h',
      sem_resposta: 'O cliente não deu nota',
      janela_fechada: 'Não enviada: janela de 24 h fechada',
      opt_out: 'Não enviada: o cliente pediu para não receber mensagens',
      falhou: 'Não foi possível enviar a pergunta',
    },
  },
});
