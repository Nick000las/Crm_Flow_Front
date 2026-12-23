/**
 * @file Textos da aba "Interesse" (nota da conversa, S2-E06).
 * Linguagem comum, sem jargão: "pontos", "faixas", "Funil" e "Etapa". O texto dos sinais vem do back
 * (`sinais[].rotulo` e `descricao`); aqui ficam só os grupos, as intenções (chaves fixas) e as mensagens.
 */
export const TEXTOS_PONTUACAO_CONFIG = Object.freeze({
  intro:
    'O Interesse, uma nota de 0 a 100, mostra quem está mais perto de comprar, a partir da conversa no WhatsApp. Ela só ajuda a equipe a priorizar: não move o negócio de etapa nem responde ao cliente. É diferente do Perfil, calculado pelas regras do CRM.',
  avancado: 'Ajuste avançado',
  avancadoAjuda:
    'Quanto cada sinal soma ou tira da nota. O padrão serve para a maioria das empresas.',
  carregando: 'Carregando o interesse…',
  erroCarregar: 'Não foi possível carregar o interesse.',
  semAcessoTitulo: 'Sem acesso a esta seção',
  semAcesso: 'Apenas o proprietário e os operadores da empresa veem como o interesse é calculado.',
  indisponivelTitulo: 'Interesse indisponível',
  indisponivel: 'Esta funcionalidade ainda não está disponível para a sua empresa.',
  somenteLeitura: 'Você pode ver como a nota é calculada. Só o proprietário altera.',
  ligar: 'Ligar o interesse',
  ligarAjuda:
    'Desligado, as pessoas deixam de receber nota e a coluna Interesse some da lista de negócios.',
  padraoDoSegmento: 'Você ainda não mudou nada: vale o padrão recomendado.',
  pontosAjuda: 'De −50 a 50. Positivo soma, negativo tira.',
  pontoCampo: (rotulo) => `Pontos: ${rotulo}`,
  grupos: Object.freeze({
    partida: Object.freeze({
      titulo: 'Ponto de partida',
      ajuda: 'Toda conversa começa com esta nota, antes de somar ou tirar pontos.',
    }),
    sinais: Object.freeze({
      titulo: 'O que a pessoa faz na conversa',
      ajuda: 'Cada sinal soma (ou tira) estes pontos quando acontece.',
    }),
    trocas: Object.freeze({
      titulo: 'Mensagens do cliente',
      ajuda: 'Cada mensagem da pessoa vale alguns pontos, até um limite.',
      porMensagem: 'Pontos por mensagem',
      maximo: 'Limite de pontos',
    }),
    intencao: Object.freeze({
      titulo: 'Intenção entendida pela IA',
      ajuda: 'O que a pessoa quer na conversa, como a IA entendeu.',
    }),
    semResposta: Object.freeze({
      titulo: 'Tempo sem resposta',
      ajuda: 'Quanto mais tempo a pessoa fica sem responder, mais a nota muda.',
      aPartirDe: 'A partir de quantos dias',
      pontos: 'Pontos',
      primeiro: 'Começa em 0 dias.',
      adicionar: 'Adicionar etapa de tempo',
      remover: (dias) => `Remover a etapa de ${dias} dias`,
      dias: (n) => (n === 1 ? '1 dia' : `${n} dias`),
    }),
  }),
  intencoes: Object.freeze({
    compra: 'Quer comprar',
    orcamento: 'Pede orçamento',
    agendamento: 'Quer agendar',
    duvida: 'Tem uma dúvida',
    saudacao: 'Só cumprimentou',
    suporte: 'Pede suporte',
    reclamacao: 'Reclamou',
    cancelamento: 'Quer cancelar',
    falar_com_pessoa: 'Pediu para falar com uma pessoa',
    agradecimento: 'Agradeceu',
    outro: 'Outra intenção',
  }),
  faixas: Object.freeze({
    titulo: 'Faixas',
    ajuda:
      'Cada faixa vai da nota mínima até antes da mínima da próxima. A primeira começa em 0. Use de 2 a 5 faixas.',
    rotulo: 'Nome da faixa',
    minimo: 'A partir de quantos pontos',
    cor: 'Cor',
    adicionar: 'Adicionar faixa',
    remover: (rotulo) => `Remover a faixa ${rotulo || 'sem nome'}`,
    primeira: 'Começa em 0.',
    linha: (n) => `Faixa ${n}`,
    novaFaixa: 'Nova faixa',
  }),
  restaurar: 'Restaurar padrão',
  restaurarAjuda: 'Volta os pesos e as faixas ao padrão recomendado. Você ainda precisa salvar.',
  restauradoAviso: 'Padrão recomendado carregado. Salve para valer.',
  salvo: 'Interesse salvo. As notas das pessoas estão sendo recalculadas.',
  confirmarTitulo: 'Salvar e recalcular as notas?',
  confirmarDescricao:
    'As notas já calculadas serão recalculadas com a nova regra, em segundo plano. Isso pode levar alguns minutos. Nada é enviado ao cliente.',
  confirmarSalvar: 'Salvar e recalcular',
  confirmarSalvando: 'Salvando…',
  continuarEditando: 'Continuar editando',
  conflitoTitulo: 'Outra pessoa salvou antes de você',
  conflito:
    'A regra mudou desde que você abriu esta tela. Carregue a versão atual para não perder o que ela fez; suas alterações aqui serão descartadas.',
  conflitoAcao: 'Carregar a versão atual',
  conflitoCarregando: 'Carregando…',
  erroRevise: 'Revise os campos marcados antes de salvar.',
  erroSalvar: 'Não foi possível salvar o interesse.',
  previa: Object.freeze({
    titulo: 'O efeito da mudança',
    ajuda: 'Mostra como as pessoas que já têm nota ficariam, sem salvar nada.',
    semMudanca: 'Mude um peso ou uma faixa para ver o efeito aqui.',
    calculando: 'Calculando o efeito…',
    erro: 'Não foi possível calcular o efeito agora.',
    tentarDeNovo: 'Tentar de novo',
    vazioTitulo: 'Ainda não há conversas com nota',
    vazioAjuda:
      'Quando as pessoas conversarem com a empresa, você verá aqui quantas ficam em cada faixa antes de salvar.',
    mudaram: (n) =>
      n === 0
        ? 'Nenhuma pessoa mudaria de nota.'
        : n === 1
          ? '1 pessoa mudaria de nota.'
          : `${n} pessoas mudariam de nota.`,
    media: (atual, previa) =>
      `Nota média: ${atual === null ? '—' : atual} hoje, ${previa === null ? '—' : previa} com a mudança.`,
    faixaLinha: (rotulo, atual, previa) => `${rotulo}: ${atual} hoje, ${previa} com a mudança`,
    total: (n) => (n === 1 ? 'De 1 pessoa que já tem nota.' : `De ${n} pessoas que já têm nota.`),
  }),
  lgpd: Object.freeze({
    titulo: 'Privacidade',
    texto:
      'Serve só para a equipe priorizar quem atender. É informação: não decide nada sozinha e nunca é enviada ao cliente. A equipe pode ver o porquê de cada nota. Dados sensíveis (saúde, religião e semelhantes) não entram como sinal, e a nota some quando a pessoa é anonimizada.',
  }),
});
