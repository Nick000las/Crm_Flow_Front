/**
 * @file Catálogo de textos da caixa de entrada do Atendimento (lista, conversa, campo de
 * resposta, janela de 24 h e tempo real).
 */
export const TEXTOS_INBOX = Object.freeze({
  titulo: 'Inbox',
  conversas: 'Conversas',
  mensagens: 'Mensagens',
  carregandoConversas: 'Carregando conversas…',
  carregandoMensagens: 'Carregando mensagens…',
  carregandoMais: 'Carregando…',
  carregarMaisConversas: 'Carregar mais conversas',
  carregarMaisMensagens: 'Carregar mensagens anteriores',
  inicioDaConversa: 'Início da conversa',
  semConversasTitulo: 'Nenhuma conversa ainda',
  semConversasDescricao:
    'Quando um cliente escrever para um canal da empresa, a conversa aparece aqui.',
  nenhumaAbertaTitulo: 'Escolha uma conversa',
  nenhumaAbertaDescricao: 'As mensagens da conversa escolhida aparecem aqui.',
  semMensagens: 'Nenhuma mensagem nesta conversa.',
  erroConversas: 'Não foi possível carregar as conversas',
  erroConversa: 'Não foi possível abrir a conversa',
  conversaNaoEncontrada: 'Esta conversa não existe ou você não tem acesso a ela.',
  acessoRevogado: 'Você não tem mais acesso a esta conversa.',
  tentarDeNovo: 'Tentar de novo',
  voltar: 'Voltar às conversas',
  contatoSemNome: 'Contato sem nome',
  semMensagemAinda: 'Sem mensagens',
  voce: 'Você',
  bot: 'Assistente',
  sistema: 'Automação',
  atendente: 'Atendente',
  responsavel: 'Responsável',
  semResponsavel: 'Sem responsável',
  canal: 'Canal',
  statusDaConversa: { aberta: 'Aberta', pausada: 'Pausada', resolvida: 'Resolvida' },
  // Campo de resposta
  campoResposta: 'Resposta',
  placeholderResposta: 'Escreva uma resposta…',
  enviar: 'Enviar',
  enviando: 'Enviando…',
  anexar: 'Anexar arquivo',
  anexarEmBreve: 'O envio de áudio, imagem e documento chega em breve.',
  atalhoEnviar: 'Ctrl + Enter envia.',
  somenteLeitura: 'A equipe da plataforma lê as conversas, mas não responde ao cliente.',
  erroEnvio: 'Não foi possível enviar a mensagem',
  // Janela de 24 h
  janelaFechadaTitulo: 'Janela de 24 horas fechada',
  janelaFechada:
    'Passaram mais de 24 horas desde a última mensagem do cliente. Para retomar a conversa, envie um template aprovado.',
  janelaNuncaAberta:
    'O cliente ainda não escreveu nesta conversa. Para iniciar o contato, envie um template aprovado.',
  janelaAbertaAte: (hora) => `Resposta livre até ${hora}.`,
  enviarTemplate: 'Enviar template',
  templateEmBreve: 'O envio de template pelo inbox chega em breve.',
  // Mídia
  midiaIndisponivel: 'Arquivo indisponível',
  previaEmBreve: 'A prévia do arquivo chega em breve.',
  transcricao: 'Transcrição',
  tipos: {
    texto: 'Mensagem',
    imagem: 'Imagem',
    audio: 'Áudio',
    video: 'Vídeo',
    documento: 'Documento',
    template: 'Template',
    interativo: 'Mensagem com botões',
    outro: 'Mensagem não suportada',
  },
  naoSuportada: 'Este tipo de mensagem ainda não aparece no inbox.',
  // Tiques
  tiques: {
    pendente: 'Enviando',
    enviado: 'Enviada',
    entregue: 'Entregue',
    lido: 'Lida',
    falhou: 'Não enviada',
  },
  motivoDoErro: 'Motivo',
  // Tempo real
  tempoRealFora:
    'Atualização automática indisponível. As conversas são relidas ao voltar para esta aba.',
  avisos: {
    pessoa_arquivada: 'A pessoa ligada a esta conversa está arquivada no CRM.',
    escrita_negada: 'O assistente não conseguiu gravar no CRM por falta de permissão.',
    canal_com_erro: 'O canal desta conversa está com erro. Peça a um administrador para revisá-lo.',
  },
});
