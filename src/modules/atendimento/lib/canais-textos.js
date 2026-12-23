/**
 * @file Catálogo de textos de UI da tela de gestão de Canais do WhatsApp.
 */
/**
 * Textos da tela Canais do WhatsApp (B6).
 */

export const TEXTOS_CANAIS = Object.freeze({
  titulo: 'Números de WhatsApp',
  subtitulo: 'Números de WhatsApp Business ligados à sua empresa.',
  novoCanal: 'Conectar número',
  editar: 'Editar',
  ativar: 'Ativar',
  desativar: 'Desativar',
  removerToken: 'Remover token',
  salvar: 'Salvar',
  salvando: 'Salvando…',
  conferindoNaMeta: 'Conferindo na Meta…',
  cancelar: 'Cancelar',
  tituloNovo: 'Conectar número',
  tituloEditar: 'Editar número',
  campoNome: 'Nome',
  campoPhoneNumberId: 'ID do número (Phone number ID)',
  campoNumeroExibicao: 'Número de exibição',
  campoWabaId: 'ID da conta (WABA ID)',
  campoToken: 'Token de acesso',
  campoAtivarAgora: 'Ativar agora',
  ajudaIdsMeta: 'Encontre no painel da Meta (WhatsApp Business).',
  ajudaNumeroExibicao: 'Só para exibição, ex.: +55 11 99999-0000.',
  ajudaTokenNovo: 'Token de acesso da Meta. Sem ele, o número não pode ser ativado.',
  ajudaTokenEdicao: 'Deixe vazio para manter o token atual.',
  ajudaAtivarAgora: 'Exige o token de acesso e o WABA ID.',
  avisoConferenciaMeta:
    'Com token e WABA ID, conferimos na Meta ao salvar se o número pertence a essa conta.',
  colunaNome: 'Nome',
  colunaNumero: 'Número',
  colunaEstado: 'Estado',
  colunaAcoes: 'Ações',
  faltaToken: 'Falta o token',
  estadoAtivo: 'Ativo',
  estadoInativo: 'Inativo',
  estadoErro: 'Erro',
  ajudaEstadoErro: 'O sistema detectou uma falha. Ative ou desative para sair deste estado.',
  desativeAntesDeRemover: 'Desative o número antes de remover o token.',
  erroCifra:
    'O servidor não está configurado para guardar tokens. Fale com o suporte da plataforma.',
  confirmarRemoverTitulo: 'Remover o token deste número?',
  confirmarRemoverDescricao: 'O número fica sem token e só volta a ser ativado com um token novo.',
  confirmarRemoverAcao: 'Remover token',
  vazioTitulo: 'Nenhum número conectado',
  vazioDescricao: 'Conecte um número de WhatsApp Business para começar.',
  criado: 'Número conectado.',
  atualizado: 'Número atualizado.',
  ativado: 'Número ativado.',
  desativado: 'Número desativado.',
  tokenRemovido: 'Token removido.',
  carregando: 'Carregando números…',
  erroNome: 'Informe um nome de até 100 caracteres.',
  erroPhoneNumberId: 'Use só dígitos, de 5 a 30.',
  erroNumeroExibicao: 'Use até 30 caracteres.',
  erroWabaId: 'Use só dígitos, até 30.',
  erroWabaParaAtivar: 'Informe o WABA ID para ativar o número.',
  erroMetaIndisponivel: 'Não foi possível conferir com a Meta agora, tente de novo.',
  erroToken: 'O token tem de 20 a 1000 caracteres.',
});

/** S3-C06: a fila e o estado do bot de cada número, na tabela de canais. */
export const TEXTOS_VINCULO_DO_CANAL = Object.freeze({
  colunaFila: 'Fila',
  colunaBot: 'Bot',
  filaPadrao: 'Fila padrão',
  filaDoCanal: (nome) => `Fila do número ${nome}`,
  filaAtualizada: 'Fila do número atualizada. Vale para as próximas conversas.',
  erroFila: 'Não foi possível mudar a fila.',
  ajudaFila:
    'Com a distribuição automática ligada, as conversas novas do número entram na fila escolhida.',
  botResponde: 'Responde',
  botDesligadoNoCanal: 'Desligado neste número',
  botDesligadoNoGeral: 'Desligado no geral',
  configurarBot: 'Configurar',
  configurarBotDoCanal: (nome) => `Configurar o bot do número ${nome}`,
});
