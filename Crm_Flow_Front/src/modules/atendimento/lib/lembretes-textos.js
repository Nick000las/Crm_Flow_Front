/**
 * @file Textos da seção "Lembretes e anamnese" (S2-B06 e S2-B07) e da situação mostrada na reserva.
 */

export const TEXTOS_LEMBRETES = Object.freeze({
  carregando: 'Carregando os lembretes…',
  titulo: 'Confirmação, lembrete e anamnese',
  descricao:
    'O cliente recebe a confirmação ao agendar, o lembrete com os botões “Confirmo” e “Quero remarcar” e, se você quiser, o formulário de anamnese.',
  janela: {
    legenda: 'Lembrete antes do agendamento',
    ajuda:
      'Sai dentro do seu horário de atendimento, nunca de madrugada. Cancelado ou remarcado antes do envio, não sai.',
    opcoes: Object.freeze([
      Object.freeze({
        valor: '24h',
        rotulo: '24 horas antes',
        descricao: 'Na véspera, com tempo para o cliente remarcar.',
      }),
      Object.freeze({
        valor: '2h',
        rotulo: '2 horas antes',
        descricao: 'Em cima da hora, para reduzir o não comparecimento.',
      }),
    ]),
    marqueAsDuas:
      'Pode marcar as duas. Quem já confirmou a presença recebe o de 2 horas só como aviso (fora da janela de 24 horas do WhatsApp, vai o mesmo template). Agendamento marcado em cima da hora recebe um só. Sem nenhuma marcada, nenhum lembrete é enviado.',
  },
  confirmacao: {
    rotulo: 'Enviar a confirmação ao agendar',
    ajuda: 'Data, hora, serviço e profissional, assim que o agendamento é confirmado.',
  },
  botoes: {
    titulo: 'O que cada botão faz',
    confirmo:
      '“Confirmo” marca a presença como confirmada pelo cliente. Não muda a etapa do negócio nem pausa o bot.',
    remarcar:
      '“Quero remarcar” devolve a conversa ao bot com os dados do agendamento, para oferecer novos horários.',
  },
  template: {
    titulo: 'Template da Meta (fora da janela de 24 horas)',
    descricao:
      'O WhatsApp só deixa mandar texto livre até 24 horas depois da última mensagem do cliente. Fora disso, é preciso um template de utilidade aprovado pela Meta. Sem template, a mensagem só sai dentro da janela; fora dela, fica “não enviado: janela fechada” e a equipe vê o motivo.',
    usar: 'Usar um template aprovado',
    nome: 'Nome do template',
    nomeAjuda: 'Exatamente como foi aprovado na Meta: minúsculas, números e _.',
    idioma: 'Idioma',
    idiomaAjuda: 'Por exemplo, pt_BR.',
    variaveis: 'Variáveis, na ordem de {{1}}, {{2}}…',
    variaveisVazio: 'Nenhuma variável: o texto do template não tem {{1}}.',
    adicionar: 'Adicionar variável',
    escolher: 'Escolher…',
    subir: 'Subir',
    descer: 'Descer',
    remover: 'Remover',
    comBotoes: 'O template tem os botões “Confirmo” e “Quero remarcar”',
    comBotoesAjuda:
      'Cadastre-os na Meta como botões de resposta rápida, nesta ordem: Confirmo, Quero remarcar.',
    sugerido: 'Texto sugerido para cadastrar na Meta',
    preencher: 'Usar o modelo sugerido',
    pendencia:
      'A aprovação é feita por você no Gerenciador do WhatsApp e leva de minutos a dias. Cadastre como categoria Utilidade.',
    sugeridoVazio: 'Carregue a tela de novo para ver o modelo sugerido.',
    variavelRotulo: Object.freeze({
      nome: 'Nome do cliente',
      data: 'Data',
      hora: 'Hora',
      servico: 'Serviço',
      profissional: 'Profissional',
      link: 'Link do formulário',
    }),
    tipos: Object.freeze({
      confirmacao: Object.freeze({
        titulo: 'Confirmação',
        descricao: 'Mensagem enviada ao confirmar o agendamento.',
      }),
      lembrete: Object.freeze({
        titulo: 'Lembrete',
        descricao: 'Mensagem enviada antes do agendamento, com os botões.',
      }),
      anamnese: Object.freeze({
        titulo: 'Anamnese',
        descricao:
          'Mensagem que leva o link do formulário. Precisa da variável “Link do formulário”.',
      }),
    }),
  },
  anamnese: {
    titulo: 'Anamnese antes da consulta',
    descricao:
      'O cliente recebe o link pessoal do formulário (o mesmo que a equipe envia pela conversa) assim que o agendamento é confirmado. Quando ele preenche, o profissional é avisado no sino (sem usuário ligado ao profissional, o aviso vai para o dono). Quem já preencheu não recebe de novo, e as respostas nunca vão na mensagem. Para agendamentos distantes, confira a validade do link no formulário.',
    padrao: 'Para todos os serviços',
    padraoAjuda: 'Vale para o serviço que não tiver regra própria abaixo.',
    formulario: 'Formulário',
    formularioVazio: 'Escolha o formulário…',
    semFormularios:
      'Nenhum formulário publicado. Crie e publique um no CRM, em Formulários, para usar aqui.',
    antecedencia: 'Reserva sem envio: horas antes',
    antecedenciaAjuda: (minimo, maximo) =>
      `Só vale se o link não saiu na confirmação (já estava marcado ou o cliente não tinha conversa). De ${minimo} a ${maximo} horas.`,
    ligar: 'Enviar a anamnese',
    porServico: 'Por serviço',
    porServicoAjuda: 'A regra do serviço vale no lugar da regra para todos.',
    servico: 'Serviço',
    servicoVazio: 'Escolha o serviço…',
    adicionarServico: 'Adicionar regra por serviço',
    removerServico: 'Remover a regra deste serviço',
    ativoNoServico: 'Enviar neste serviço',
    semServicos: 'Nenhum serviço cadastrado na agenda.',
    todosOsServicos: 'Todos os serviços já têm regra.',
    vazio: 'Nenhuma anamnese configurada: nada é enviado.',
  },
  salvar: 'Salvar lembretes',
  salvando: 'Salvando…',
  salvo: 'Lembretes salvos.',
  descartarDescricao: 'Os lembretes alterados e não salvos serão descartados.',
  quemEnvia:
    'O link da anamnese é gerado em nome de quem salvou esta tela. Se você mudar de dono, salve de novo.',
  erroNoCampo: 'Corrija os campos em destaque.',
  naoEntrou: 'Esta seção é só do dono, com o atendimento ativo.',
});

/** Rótulos da situação mostrada na reserva e na ficha. */
export const TEXTOS_SITUACAO_DOS_LEMBRETES = Object.freeze({
  titulo: 'Lembretes',
  confirmacao: 'Confirmação',
  lembrete: 'Lembrete',
  lembreteDuasHoras: 'Lembrete de 2 h',
  anamnese: 'Anamnese',
  presenca: 'Presença',
  anamneseSituacao: Object.freeze({
    enviada: 'enviada',
    preenchida: 'preenchida',
    pendente: 'pendente',
  }),
  presencaConfirmada: 'confirmada pelo cliente',
  presencaPediuRemarcar: 'cliente pediu para remarcar',
  presencaSemResposta: 'sem resposta',
  estados: Object.freeze({
    tentando: 'enviando',
    enviado: 'enviado',
    nao_enviado: 'não enviado',
    falhou: 'falhou',
    cancelado: 'cancelado',
  }),
  motivos: Object.freeze({
    janela_fechada: 'janela de 24 horas fechada e sem template',
    opt_out: 'o cliente não quer receber mensagens',
    contato_bloqueado: 'contato bloqueado pela equipe',
    ja_enviada: 'já enviado há pouco',
    sem_horario_de_envio: 'sem horário para enviar',
    anonimizada: 'pessoa anonimizada',
    sem_pessoa: 'agendamento sem cliente',
    sem_conversa: 'cliente sem conversa no WhatsApp',
    ja_preenchida: 'o formulário já foi preenchido',
    envio_falhou: 'falha no envio',
    reserva_cancelada: 'agendamento cancelado',
    reserva_remarcada: 'agendamento remarcado',
    numero_pausado: 'número com qualidade baixa na Meta: tenta de novo até o horário',
  }),
  erro: 'Não foi possível ler a situação dos lembretes.',
});
