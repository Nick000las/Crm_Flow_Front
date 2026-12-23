/**
 * @file Textos da lista de espera na agenda (S3-B02): a tela da equipe e a configuração dos avisos.
 */
export const TEXTOS_LISTA_DE_ESPERA = Object.freeze({
  titulo: 'Lista de espera',
  descricao:
    'Quem pediu um horário que não havia. Quando uma reserva compatível é cancelada ou remarcada, o sistema avisa pela conversa, na ordem da lista. Nada é reservado sozinho: o cliente responde e o agendamento segue normal.',
  abrir: 'Lista de espera',
  voltar: 'Agenda',
  filtro: 'Mostrar',
  estados: Object.freeze({
    aguardando: 'Aguardando',
    atendida: 'Agendou',
    removida: 'Removida',
    expirada: 'Expirou',
    todas: 'Todas',
  }),
  periodos: Object.freeze({
    manha: 'de manhã',
    tarde: 'à tarde',
    noite: 'à noite',
    qualquer: 'qualquer horário',
  }),
  origens: Object.freeze({ bot: 'pelo bot', equipe: 'pela equipe', link: 'pelo link' }),
  clienteSemNome: 'Cliente',
  qualquerServico: 'Qualquer serviço',
  comQualquer: 'com qualquer profissional',
  naUnidade: (nome) => `na unidade ${nome}`,
  com: (nome) => `com ${nome}`,
  entrouEm: (quando, origem) => `Entrou em ${quando} ${origem}`,
  expiraEm: (quando) => `expira em ${quando}`,
  avisos: (n, quando) =>
    n === 0
      ? 'Ainda não avisado'
      : `Avisado ${n === 1 ? '1 vez' : `${n} vezes`}, a última em ${quando}`,
  remover: 'Remover',
  vazioTitulo: 'Ninguém na lista de espera',
  vazioDescricao:
    'Quando o bot não acha horário, ele pode oferecer a lista de espera ao cliente (libere a ação "Pôr na lista de espera" em Atendimento > Configurações > Autonomia).',
  erro: 'Não foi possível carregar a lista de espera',
  mostrando: (n, total) => `Mostrando ${n} de ${total}`,
  verMais: 'Ver mais',
  removida: 'Entrada removida da lista de espera.',
  confirmarRemover: Object.freeze({
    titulo: 'Remover da lista de espera?',
    descricao: (quem) =>
      `${quem} não será mais avisado(a) quando abrir um horário. Isso não cancela nenhum agendamento.`,
    rotulo: 'Remover',
    pendente: 'Removendo…',
  }),
  config: Object.freeze({
    titulo: 'Avisos da lista de espera',
    descricao:
      'Quantas pessoas são avisadas por vez quando abre um horário, quanto tempo elas têm para responder antes de a vez passar e quanto tempo a pessoa fica na lista. Os avisos saem só no horário de atendimento.',
    ativos: 'Avisar quem está na lista quando abrir um horário',
    ativosAjuda: 'Desligado, ninguém é avisado (as entradas continuam na lista).',
    lote: 'Pessoas avisadas por vez',
    janela: 'Minutos para responder antes de avisar o próximo',
    validade: 'Dias na lista (no máximo)',
    templateTitulo: 'Template aprovado na Meta (fora da janela de 24 h)',
    templateAjuda:
      'Sem template, quem não conversou nas últimas 24 horas não recebe o aviso e a vez passa ao próximo. Cadastre na Meta como Utilidade e informe aqui o nome aprovado.',
    templateNome: 'Nome do template',
    templateIdioma: 'Idioma',
    templateVariaveis: 'Variáveis do texto, na ordem (separe por vírgula)',
    usarSugerido: 'Usar o modelo sugerido',
    sugerido: 'Texto sugerido para cadastrar na Meta',
    avancado: 'Avançado: usar outro modelo',
    emUso: (nome) => `Modelo escolhido: ${nome}. Salve para valer.`,
    semTemplate: 'Deixe o nome em branco para não usar template.',
    salvar: 'Salvar',
    salvando: 'Salvando…',
    salvo: 'Configuração da lista de espera salva.',
    erro: 'Não foi possível carregar a configuração dos avisos',
    erros: Object.freeze({
      faixa: (min, max) => `Use um número inteiro de ${min} a ${max}.`,
      nome: 'Use só letras minúsculas, números e _ no nome do template.',
      idioma: 'Use o código do idioma, como pt_BR.',
      variaveis: (aceitas) => `Use só: ${aceitas.join(', ')}.`,
    }),
  }),
});
