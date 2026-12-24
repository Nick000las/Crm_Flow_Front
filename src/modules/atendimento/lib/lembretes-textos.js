/**
 * @file Textos da seção "Lembretes e anamnese" (S2-B06 e S2-B07) e da situação mostrada na reserva.
 */

export const TEXTOS_LEMBRETES = Object.freeze({
  carregando: 'Carregando os lembretes…',
  descricao:
    'Depois de 24 horas sem mensagem do cliente, o WhatsApp só entrega mensagens aprovadas pela Meta. Escolha uma em cada aviso: sem ela, o aviso não chega a esses clientes e a equipe vê o motivo.',
  saibaMais: 'Saiba mais',
  cartoes: Object.freeze({
    confirmacao: Object.freeze({
      titulo: 'Ao agendar',
      descricao: 'Data, hora, serviço e profissional, assim que o agendamento é confirmado.',
    }),
    lembrete: Object.freeze({
      titulo: 'Antes do horário',
      descricao: 'Lembrete com os botões “Confirmo” e “Quero remarcar”.',
    }),
    anamnese: Object.freeze({
      titulo: 'Anamnese',
      descricao: 'Link do formulário para o cliente preencher antes da consulta.',
    }),
  }),
  janela: {
    legenda: 'Quando enviar o lembrete',
    ligar: 'Enviar o lembrete',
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
      'Pode marcar as duas. Quem já confirmou a presença recebe o de 2 horas só como aviso (depois de 24 horas sem escrever, vai a mesma mensagem aprovada). Agendamento marcado em cima da hora recebe um só. Sem nenhuma marcada, nenhum lembrete é enviado.',
  },
  confirmacao: {
    rotulo: 'Enviar a confirmação ao agendar',
  },
  botoes: {
    confirmo:
      '“Confirmo” marca a presença como confirmada pelo cliente. Não muda a etapa do negócio nem pausa o bot.',
    remarcar:
      '“Quero remarcar” devolve a conversa ao bot com os dados do agendamento, para oferecer novos horários.',
  },
  template: {
    usar: 'Usar uma mensagem aprovada',
    nome: 'Nome da mensagem aprovada',
    nomeAjuda: 'Exatamente como foi aprovado na Meta: minúsculas, números e _.',
    mensagem: 'Mensagem aprovada',
    escolhaMensagem: 'Escolha a mensagem',
    naoAprovada: (nome) => `${nome} (não aprovada)`,
    criar: 'Criar com o texto sugerido',
    textoDaMensagem: 'Texto que o cliente recebe',
    lacunasAjuda: 'Escolha o que o sistema coloca em cada lacuna.',
    lacuna: (n) => `Lacuna ${n}`,
    escolherLacuna: 'Escolha…',
    semLacuna: 'não escolhido',
    avancado: 'Avançado',
    avancadoAjuda:
      'Use só se a mensagem foi aprovada na Meta e não aparece na lista. Os dados precisam ser iguais aos de lá.',
    nenhumaAprovada:
      'Você ainda não tem mensagem aprovada para este aviso. Crie com o texto pronto abaixo e envie para a Meta aprovar.',
    sugeridoPendente:
      'A mensagem com este texto já foi criada e espera a aprovação da Meta. Quando for aprovada, ela aparece na lista para você escolher.',
    sugeridoParado: 'A mensagem com este texto já foi criada, mas ainda não foi aprovada.',
    verSituacao: 'Ver a situação',
    idioma: 'Idioma',
    idiomaAjuda: 'Por exemplo, pt_BR.',
    variaveis: 'Variáveis, na ordem de {{1}}, {{2}}…',
    variaveisVazio: 'Nenhuma variável: o texto da mensagem não tem {{1}}.',
    adicionar: 'Adicionar variável',
    subir: 'Subir',
    descer: 'Descer',
    remover: 'Remover',
    comBotoes: 'A mensagem tem os botões “Confirmo” e “Quero remarcar”',
    comBotoesAjuda:
      'Cadastre-os na Meta como botões de resposta rápida, nesta ordem: Confirmo, Quero remarcar.',
    sugerido: 'Texto sugerido',
    preencher: 'Já aprovei esta mensagem na Meta',
    pendencia: 'Quem aprova é a Meta, e leva de minutos a dias.',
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
        descricao: 'Para quem não escreve há mais de 24 horas.',
      }),
      lembrete: Object.freeze({
        titulo: 'Lembrete',
        descricao: 'Para quem não escreve há mais de 24 horas.',
      }),
      anamnese: Object.freeze({
        titulo: 'Anamnese',
        descricao:
          'Para quem não escreve há mais de 24 horas. Precisa da variável “Link do formulário”.',
      }),
    }),
  },
  anamnese: {
    explicacao:
      'O cliente recebe o link pessoal do formulário (o mesmo que a equipe envia pela conversa) assim que o agendamento é confirmado. Quando ele preenche, o profissional é avisado no sino (sem usuário ligado ao profissional, o aviso vai para o dono). Quem já preencheu não recebe de novo, e as respostas nunca vão na mensagem. Para agendamentos distantes, confira a validade do link no formulário.',
    padrao: 'Para todos os serviços',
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
  salvo: 'Lembretes salvos.',
  quemEnvia:
    'O link da anamnese é gerado em nome de quem salvou esta tela. Se você mudar de dono, salve de novo.',
  erroNoCampo: 'Corrija os campos em destaque.',
  naoEntrou: 'Só o proprietário da conta altera os lembretes.',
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
    janela_fechada: 'mais de 24 horas sem escrever e sem mensagem aprovada',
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
