/**
 * @file Textos das etiquetas de conversa (S2-A07, INB-20): o filtro da lista, o combobox na
 * conversa e a tela Atendimento → Etiquetas. Etiqueta é da conversa; tag é da pessoa no CRM.
 */
export const TEXTOS_ETIQUETAS = Object.freeze({
  // Filtro da lista
  filtroTitulo: 'Filtrar por etiqueta',
  filtroRotulo: 'Etiquetas',
  todasEAs: 'Todas',
  modoGrupo: 'Como combinar as etiquetas',
  modoOu: 'Qualquer uma',
  modoE: 'Todas juntas',
  limparFiltro: 'Limpar etiquetas',
  etiquetaRemovidaDoFiltro:
    'Uma etiqueta do filtro não existe mais ou está desativada. Limpe o filtro para ver as conversas.',
  semEtiquetasParaFiltrar: 'Ainda não há etiquetas.',
  criarEtiquetas: 'Criar etiquetas',
  carregandoFiltro: 'Carregando etiquetas…',
  erroFiltro: 'Não foi possível carregar as etiquetas.',
  contagemDaEtiqueta: (nome, total) =>
    `${nome}, ${total === 1 ? '1 conversa aberta' : `${total} conversas abertas`}`,

  // Na conversa
  daConversa: 'Etiquetas da conversa',
  etiquetasDaLinha: 'Etiquetas',
  adicionar: 'Etiqueta',
  adicionarAriaLabel: 'Adicionar etiqueta à conversa',
  tirar: (nome) => `Tirar a etiqueta ${nome}`,
  buscar: 'Buscar etiqueta',
  buscarPlaceholder: 'Digite para buscar…',
  opcoes: 'Etiquetas disponíveis',
  nenhumaEncontrada: 'Nenhuma etiqueta com esse nome.',
  todasJaPostas: 'Todas as etiquetas ativas já estão nesta conversa.',
  semEtiquetasNoCatalogo: 'A empresa ainda não criou etiquetas.',
  semEtiquetasNoCatalogoDono: 'Crie a primeira em Atendimento → Etiquetas.',
  abrirCatalogo: 'Gerenciar etiquetas',
  carregandoOpcoes: 'Carregando etiquetas…',
  erroOpcoes: 'Não foi possível carregar as etiquetas.',
  postada: (nome) => `Etiqueta ${nome} posta na conversa.`,
  tirada: (nome) => `Etiqueta ${nome} tirada da conversa.`,
  desativadaNaConversa: 'desativada',
  limiteDaConversa: (maximo) => `Limite de ${maximo} etiquetas por conversa.`,
  tentarDeNovo: 'Tentar de novo',
  erroAoPor: 'Não foi possível pôr a etiqueta.',
  erroAoTirar: 'Não foi possível tirar a etiqueta.',
  maisNaLista: (quantas) => `+${quantas}`,

  // Tela de gestão
  titulo: 'Etiquetas de conversa',
  subtitulo:
    'Organize as conversas com etiquetas como “Reclamação” ou “Aguardando pagamento”. A equipe põe e tira; o bot só usa as que existirem aqui.',
  diferencaDaTag:
    'Não é a tag do CRM: a etiqueta vale só para a conversa, e a tag acompanha a pessoa em todo o CRM.',
  nova: 'Nova etiqueta',
  carregando: 'Carregando etiquetas…',
  erroCarregar: 'Não foi possível carregar as etiquetas',
  vazioTitulo: 'Nenhuma etiqueta ainda',
  vazioDescricao:
    'Crie as etiquetas que sua equipe usa para separar as conversas, por exemplo “Dúvida”, “Reclamação” e “Aguardando pagamento”. O bot também poderá usá-las, se você liberar “Pôr etiqueta na conversa”.',
  usarExemplo: 'Criar etiquetas de exemplo',
  exemplos: Object.freeze([
    { nome: 'Dúvida', cor: 'azul' },
    { nome: 'Reclamação', cor: 'vermelho' },
    { nome: 'Aguardando pagamento', cor: 'amarelo' },
  ]),
  usoDoLimite: (total, maximo) => `${total} de ${maximo} etiquetas`,
  limiteAtingido: (maximo) =>
    `O catálogo chegou a ${maximo} etiquetas. Desative alguma que não usa mais.`,
  colunaNome: 'Etiqueta',
  colunaConversas: 'Conversas abertas',
  conversaAberta: 'conversa aberta',
  colunaSituacao: 'Situação',
  colunaAcoes: 'Ações',
  ativa: 'Ativa',
  desativada: 'Desativada',
  editar: 'Editar',
  editarAria: (nome) => `Editar a etiqueta ${nome}`,
  desativar: 'Desativar',
  desativarAria: (nome) => `Desativar a etiqueta ${nome}`,
  reativar: 'Reativar',
  reativarAria: (nome) => `Reativar a etiqueta ${nome}`,
  desativadaAviso: (nome) =>
    `Etiqueta ${nome} desativada. Ninguém mais a põe em conversas, e as que já a têm continuam com ela.`,
  reativadaAviso: (nome) => `Etiqueta ${nome} reativada.`,
  criadaAviso: (nome) => `Etiqueta ${nome} criada.`,
  salvaAviso: (nome) => `Etiqueta ${nome} salva.`,
  exemplosCriados: 'Etiquetas de exemplo criadas.',
  erroAoMudar: 'Não foi possível mudar a etiqueta',
  mostrarDesativadas: 'Mostrar desativadas',
  semAcessoTitulo: 'Só o proprietário gerencia as etiquetas',
  semAcessoDescricao:
    'Você pode pôr e tirar etiquetas nas conversas, nas Conversas. Para criar ou mudar etiquetas, peça ao proprietário da conta.',
  irParaInbox: 'Ir para Conversas',

  // Diálogo
  tituloNovo: 'Nova etiqueta',
  tituloEditar: 'Editar etiqueta',
  descricaoDialogo: 'O nome aparece na conversa e no filtro da lista.',
  campoNome: 'Nome',
  nomeAjuda: (maximo) => `Até ${maximo} caracteres. Não repete outra etiqueta.`,
  campoCor: 'Cor',
  corAjuda: 'A cor ajuda a achar a etiqueta de relance.',
  previa: 'Como vai aparecer',
  salvar: 'Salvar',
  salvando: 'Salvando…',
  cancelar: 'Cancelar',
  fechar: 'Fechar',
  nomesDasCores: Object.freeze({
    cinza: 'Cinza',
    vermelho: 'Vermelho',
    laranja: 'Laranja',
    amarelo: 'Amarelo',
    verde: 'Verde',
    azul: 'Azul',
    roxo: 'Roxo',
    rosa: 'Rosa',
  }),
  erros: Object.freeze({
    nomeVazio: 'Informe o nome da etiqueta.',
    nomeGrande: (maximo) => `O nome tem até ${maximo} caracteres.`,
    nomeRepetido: 'Já existe uma etiqueta com este nome.',
  }),
});
