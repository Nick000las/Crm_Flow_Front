/**
 * @file Textos da seção "Equipes e filas" das Configurações do Atendimento e do controle de presença
 * do inbox (S3-C01 a S3-C03): o roteamento por carteira, as filas, o limite de conversas e o
 * "Disponível/Ausente" de quem atende.
 */
export const TEXTOS_EQUIPES = Object.freeze({
  carregando: 'Carregando equipes e filas…',
  erroCarregarTitulo: 'Não foi possível carregar as equipes',
  erroSalvar: 'Não foi possível salvar',
  salvo: 'Alterações salvas',
  soDono: 'Só o dono da conta muda esta configuração.',
  descricao:
    'Quando o roteamento está ligado, a conversa que precisa de uma pessoa vai primeiro para o responsável do cliente no CRM. Se ele estiver ausente ou no limite, vai para a pessoa disponível da fila com menos conversas abertas. Sem ninguém disponível, fica na fila sem dono, visível a toda a equipe.',

  roteamentoTitulo: 'Roteamento automático',
  roteamentoChave: 'Distribuir conversas automaticamente',
  roteamentoLigado:
    'Ligado: conversas novas e as que o bot passa para a equipe ganham um responsável.',
  roteamentoDesligado:
    'Desligado: as conversas chegam sem responsável e quem quiser pega, como hoje.',
  regras: [
    'Conversa que já tem responsável nunca é tirada de ninguém.',
    'Fora do horário de atendimento da empresa, todos contam como ausentes.',
    'Enquanto o bot atende, a conversa espera; ela é distribuída quando o bot passa para a equipe.',
  ],
  foraDoHorarioAgora:
    'Agora a empresa está fora do horário de atendimento: ninguém recebe conversa.',

  limitePadraoRotulo: 'Limite de conversas abertas por pessoa',
  limitePadraoAjuda: (min, max) =>
    `Deixe vazio para não ter limite. De ${min} a ${max}. Vale para quem não tem limite próprio.`,
  limiteInvalido: (min, max) => `Informe um número inteiro de ${min} a ${max}, ou deixe vazio.`,
  semLimite: 'Sem limite',
  salvarLimitePadrao: 'Salvar limite',
  salvando: 'Salvando…',

  filasTitulo: 'Filas',
  filasDescricao:
    'Quem está numa fila recebe as conversas dela. A fila padrão recebe as conversas dos números sem fila própria.',
  padrao: 'Padrão',
  semDono: (n) => (n === 1 ? '1 conversa sem dono' : `${n} conversas sem dono`),
  membros: (n) => (n === 1 ? '1 pessoa' : `${n} pessoas`),
  semMembros: 'Ninguém nesta fila: as conversas dela ficam sem dono.',
  novaFila: 'Nova fila',
  editarFila: 'Editar fila',
  apagarFila: 'Apagar fila',
  nomeDaFila: 'Nome da fila',
  pessoasDaFila: 'Quem recebe as conversas desta fila',
  salvarFila: 'Salvar fila',
  cancelar: 'Cancelar',
  nomeObrigatorio: 'Informe o nome da fila.',
  nomeLongo: (max) => `O nome aceita até ${max} caracteres.`,
  apagarTitulo: 'Apagar esta fila?',
  apagarDescricao:
    'As conversas dela ficam sem fila e continuam com quem estão. As pessoas não são apagadas.',
  apagarConfirmar: 'Apagar fila',
  apagando: 'Apagando…',
  limiteDeFilas: (max) => `O limite é de ${max} filas.`,

  atendentesTitulo: 'Pessoas do atendimento',
  atendentesDescricao:
    'A presença é marcada por cada pessoa na caixa de entrada. Aqui você vê quem está disponível e define o limite de cada um.',
  colunaPessoa: 'Pessoa',
  colunaPresenca: 'Presença',
  colunaConversas: 'Conversas abertas',
  colunaLimite: 'Limite próprio',
  limiteProprioRotulo: (nome) => `Limite próprio de ${nome}`,
  limiteProprioPlaceholder: 'Padrão',
  salvarLimite: 'Salvar',
  presenca: {
    disponivel: 'Disponível',
    ausente: 'Ausente',
    foraDoHorario: 'Fora do horário',
  },
  noLimite: 'No limite',
  carga: (abertas, limite) =>
    limite === null || limite === undefined ? `${abertas}` : `${abertas} de ${limite}`,
});

/** Textos do controle de presença no inbox. */
export const TEXTOS_PRESENCA = Object.freeze({
  rotulo: 'Disponível para novas conversas',
  disponivel: 'Disponível',
  ausente: 'Ausente',
  foraDoHorario: 'Fora do horário de atendimento: você não recebe conversas novas agora.',
  ausenteAjuda: 'Ausente: você não recebe conversas novas. As que já são suas continuam com você.',
  disponivelAjuda: 'Você recebe conversas novas da sua carteira e das suas filas.',
  carga: (abertas, limite) =>
    limite === null || limite === undefined
      ? `${abertas} ${abertas === 1 ? 'conversa aberta' : 'conversas abertas'}`
      : `${abertas} de ${limite} conversas`,
  erroSalvar: 'Não foi possível mudar sua presença',
});

/** Textos da presença e da carga no seletor da transferência (S3-C03). */
/** S3-C06: o aviso do back depois de assumir uma conversa acima do limite (EQP-04). */
export const TEXTOS_AVISO_DE_LIMITE = Object.freeze({
  acima: (abertas, limite) =>
    `Você ficou com ${abertas} conversas abertas, acima do seu limite de ${limite}.`,
});

export const TEXTOS_DESTINO = Object.freeze({
  ausente: 'ausente',
  carga: (abertas, limite) =>
    limite === null || limite === undefined
      ? `${abertas} ${abertas === 1 ? 'aberta' : 'abertas'}`
      : `${abertas} de ${limite}`,
  noLimite: (nome, abertas, limite) =>
    `${nome} já está com ${abertas} de ${limite} conversas. Você pode transferir assim mesmo: a conversa passa do limite dela.`,
});
