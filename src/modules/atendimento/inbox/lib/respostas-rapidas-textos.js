/**
 * @file Textos das respostas rápidas (S2-G03, INB-05): o "/" do compositor e a tela Atendimento →
 * Respostas rápidas.
 */
export const TEXTOS_RESPOSTAS_RAPIDAS = Object.freeze({
  // Compositor
  listaAria: 'Respostas rápidas',
  opcaoAria: (atalho, titulo) => `/${atalho}, ${titulo}`,
  dicaDoComando: 'Digite / para usar uma resposta rápida.',
  nenhumaEncontrada: 'Nenhuma resposta rápida com esse atalho.',
  semRespostas: 'A empresa ainda não cadastrou respostas rápidas.',
  semRespostasDono: 'Cadastre em Atendimento → Respostas rápidas.',
  abrirCadastro: 'Cadastrar respostas rápidas',
  carregando: 'Carregando respostas rápidas…',
  erroCarregar: 'Não foi possível carregar as respostas rápidas.',
  usadaAviso: 'Resposta inserida. Revise e envie.',

  // Gestão
  titulo: 'Respostas rápidas',
  subtitulo:
    'Textos prontos que a equipe chama digitando “/” no campo de resposta. A resposta entra no campo para a pessoa revisar antes de enviar.',
  variaveisAjuda:
    'Variáveis: {{nome}}, {{primeiro_nome}}, {{telefone}} e {{atendente}}. Com texto de reserva se o dado faltar: {{primeiro_nome|tudo bem}}.',
  nova: 'Nova resposta',
  tituloNova: 'Nova resposta rápida',
  tituloEditar: 'Editar resposta rápida',
  descricaoDialogo:
    'O atalho é o que a equipe digita depois da barra. O texto pode usar variáveis do contato.',
  campoAtalho: 'Atalho',
  atalhoAjuda: (maximo) => `Até ${maximo} letras minúsculas, números, _ ou -. Sem a barra.`,
  campoTitulo: 'Título',
  tituloAjuda: 'Aparece na lista de sugestões.',
  campoTexto: 'Texto',
  previa: 'Prévia com um contato de exemplo',
  contatoDeExemplo: { nome: 'Ana Souza', telefone: '+55 11 90000-0000', atendente: 'Carlos' },
  cancelar: 'Cancelar',
  salvar: 'Salvar',
  salvando: 'Salvando…',
  editar: 'Editar',
  editarAria: (atalho) => `Editar a resposta /${atalho}`,
  apagar: 'Excluir',
  apagarAria: (atalho) => `Excluir a resposta /${atalho}`,
  apagarTitulo: 'Excluir a resposta rápida?',
  apagarDescricao: (atalho) =>
    `A resposta /${atalho} deixa de existir. Isso não pode ser desfeito.`,
  apagando: 'Apagando…',
  ativa: 'Ativa',
  desativada: 'Desativada',
  ativarAria: (atalho) => `Reativar a resposta /${atalho}`,
  desativarAria: (atalho) => `Desativar a resposta /${atalho}`,
  criadaAviso: (atalho) => `Resposta /${atalho} criada.`,
  salvaAviso: (atalho) => `Resposta /${atalho} salva.`,
  apagadaAviso: (atalho) => `Resposta /${atalho} excluída.`,
  desativadaAviso: (atalho) => `Resposta /${atalho} desativada.`,
  reativadaAviso: (atalho) => `Resposta /${atalho} reativada.`,
  erroAoMudar: 'Não foi possível salvar a mudança.',
  erroCarregarTela: 'Não foi possível carregar as respostas rápidas.',
  tentarDeNovo: 'Tentar de novo',
  vazioTitulo: 'Nenhuma resposta rápida ainda',
  vazioDescricao:
    'Cadastre as respostas que a equipe repete todo dia, como saudação, endereço e formas de pagamento.',
  usoDoLimite: (usadas, limite) => `${usadas} de ${limite} respostas.`,
  limiteAtingido: (limite) => `Chegou a ${limite} respostas. Apague alguma para criar outra.`,
  semAcessoTitulo: 'Só o dono gerencia as respostas rápidas',
  semAcessoDescricao: 'Peça ao dono da empresa para cadastrar ou mudar as respostas.',
  irParaInbox: 'Ir para Conversas',
  carregandoTela: 'Carregando respostas rápidas…',

  // Erros de validação
  erroAtalhoVazio: 'Informe o atalho.',
  erroAtalhoInvalido: (maximo) =>
    `O atalho tem de 1 a ${maximo} letras minúsculas, números, _ ou -.`,
  erroTituloVazio: 'Informe o título.',
  erroTextoVazio: 'Informe o texto.',
  erroTextoGrande: (maximo) => `O texto tem até ${maximo} caracteres.`,
  erroVariavelDesconhecida: (nome) =>
    `A variável {{${nome}}} não existe. Use {{nome}}, {{primeiro_nome}}, {{telefone}} ou {{atendente}}.`,
  erroVariavelMalFormada:
    'Há uma variável mal escrita no texto. Use o formato {{nome}} ou {{nome|cliente}}.',
});
