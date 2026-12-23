/**
 * @file Catálogo de textos da área "Perguntas sem resposta" da Base de conhecimento (S2-C06):
 * o que os clientes perguntam e o bot não soube responder. Os estados vazios ensinam e dizem a
 * privacidade com clareza.
 */
export const TEXTOS_LACUNAS = Object.freeze({
  titulo: 'Perguntas sem resposta',
  descricao:
    'O que os clientes perguntaram e o bot não soube, das que mais se repetem para as que menos.',
  privacidade: (dias) =>
    `Privacidade: guardamos só o texto da pergunta, sem nome, telefone nem a conversa, com CPF, cartão, e-mail, links e números longos escondidos. Cada pergunta sai desta lista ${dias} dias depois da última vez em que apareceu.`,
  carregando: 'Carregando as perguntas sem resposta…',
  erroCarregarTitulo: 'Não foi possível carregar as perguntas sem resposta',
  erroAcaoTitulo: 'Não foi possível salvar sua escolha',

  filtrosRotulo: 'Mostrar perguntas',
  filtros: Object.freeze({
    aberta: 'Para responder',
    resolvida: 'Já respondidas',
    ignorada: 'Ignoradas',
  }),

  vezes: (total) => (total === 1 ? '1 vez' : `${total} vezes`),
  nosSeteDias: (total) => `${total} nos últimos 7 dias`,
  nosTrintaDias: (total) => `${total} nos últimos 30 dias`,
  ultimaVez: (quando) => `Última vez: ${quando}`,
  reaberta: 'Voltou a aparecer depois de respondida',
  hoje: 'hoje',
  ontem: 'ontem',
  haDias: (dias) => `há ${dias} dias`,

  adicionar: 'Responder',
  adicionarDe: (pergunta) => `Responder a pergunta: ${pergunta}`,
  maisAcoes: (pergunta) => `Mais ações da pergunta: ${pergunta}`,
  adicionarAjuda:
    'Abre o formulário da pergunta frequente com esta pergunta já escrita. Você escreve a resposta e salva; nada é salvo sozinho.',
  documento: Object.freeze({
    botao: 'Criar documento',
    titulo: 'Responder com um documento',
    descricao:
      'O texto vira um documento que o bot consulta e a pergunta sai da lista. Nada é salvo antes de você confirmar.',
    campoTitulo: 'Título',
    campoTexto: 'Resposta',
    campoValidade: 'Válido até (opcional)',
    faltaTitulo: 'Dê um título ao documento.',
    faltaTexto: 'Escreva a resposta.',
    salvar: 'Criar documento',
    salvando: 'Criando…',
    cancelar: 'Cancelar',
    erro: 'Não foi possível criar o documento',
    criado: 'Documento criado e pergunta marcada como respondida.',
    falhou:
      'O documento foi guardado, mas não foi processado: a pergunta continua aberta. Reprocesse o documento e marque "Já respondida".',
  }),
  resolver: 'Já respondida',
  ignorar: 'Ignorar',
  reabrir: 'Voltar para a lista',
  reabrirDe: (pergunta) => `Voltar para a lista a pergunta: ${pergunta}`,
  faqCheia: (maximo) =>
    `A lista de perguntas frequentes já tem ${maximo} itens ativos. Desative ou exclua alguma antes de adicionar outra.`,

  avisos: Object.freeze({
    salvoEResolvido:
      'Resposta salva na base e pergunta marcada como respondida. Ela volta aqui se os clientes continuarem perguntando.',
    salvoSemResolver:
      'Resposta salva na base. Não conseguimos marcar a pergunta como respondida: use "Já respondida".',
    resolvida: 'Pergunta marcada como respondida.',
    ignorada: 'Pergunta ignorada. Não voltaremos a mostrar perguntas parecidas.',
    reaberta: 'Pergunta de volta na lista.',
  }),

  vazio: Object.freeze({
    aberta: Object.freeze({
      titulo: 'Nenhuma pergunta sem resposta',
      descricao:
        'Quando um cliente perguntar algo que o bot não sabe, a pergunta aparece aqui. É só escrever a resposta e salvar.',
    }),
    resolvida: Object.freeze({
      titulo: 'Nenhuma pergunta marcada como respondida',
      descricao: 'As perguntas que você marcar como "Já respondida" ficam guardadas aqui.',
    }),
    ignorada: Object.freeze({
      titulo: 'Nenhuma pergunta ignorada',
      descricao:
        'As perguntas que você ignorar ficam aqui. Você pode trazer de volta para a lista quando quiser.',
    }),
  }),
});
