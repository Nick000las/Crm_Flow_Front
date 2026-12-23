/**
 * @file Textos do painel do rascunho do bot (S1-D01-front).
 */
export const TEXTOS_RASCUNHO = Object.freeze({
  titulo: 'Rascunho do bot',
  pendente: 'Aguardando aprovação',
  /** Bloco que junta o que espera decisão, no celular. */
  paraAprovar: (acoes, respostas) =>
    `${[
      acoes > 0 && `${acoes} ${acoes === 1 ? 'ação' : 'ações'}`,
      respostas > 0 && `${respostas} resposta`,
    ]
      .filter(Boolean)
      .join(' e ')} para aprovar`,
  explicacao:
    'Revise antes de enviar. Se houver prazo de aprovação configurado, ele continua valendo.',
  somenteLeitura: 'A equipe da plataforma lê o rascunho, mas não decide por ele.',
  janelaFechada:
    'O cliente não escreve há mais de 24 horas: este rascunho não pode ser enviado. Você ainda pode assumir.',
  semTexto: 'O texto deste rascunho não existe mais. Edite antes de enviar.',
  aprovar: 'Aprovar',
  aprovando: 'Aprovando…',
  editar: 'Editar',
  assumir: 'Assumir',
  assumindo: 'Assumindo…',
  campoDeEdicao: 'Texto do rascunho',
  enviarEdicao: 'Enviar edição',
  enviandoEdicao: 'Enviando…',
  cancelar: 'Cancelar',
  descartar: 'Descartar meu texto',
  fechar: 'Fechar',
  mudouNaEdicao:
    'Este rascunho não está mais pendente. Seu texto continua aqui para copiar; nada foi enviado por você.',
  contador: (usados, maximo) => `${usados}/${maximo}`,
  erroCarregar: 'Não foi possível carregar o rascunho do bot',
  erroAcao: 'Não foi possível concluir a ação no rascunho',
  erroIncerto: 'Confira a conversa antes de responder: a mensagem pode ter saído',
  /** R-25: a fila de envio estava fora; o back diz o resto (o rascunho continua pendente). */
  erroFilaFora: 'A mensagem não foi enviada',
  tentarDeNovo: 'Tentar de novo',
  /** Por ação (`ACOES_DO_RASCUNHO`). */
  feito: {
    aprovar: 'Rascunho aprovado e enviado.',
    editar: 'Texto editado enviado.',
    assumir: 'Você assumiu a resposta. O rascunho foi descartado.',
  },
  envioFalhou: (motivo) =>
    ['Rascunho decidido, mas a mensagem não foi enviada.', motivo].filter(Boolean).join(' '),
  conflitos: {
    rascunho_ja_decidido: 'Este rascunho já foi decidido por outra pessoa.',
    rascunho_obsoleto:
      'O cliente escreveu de novo (ou alguém já respondeu). O rascunho ficou desatualizado e não foi enviado.',
    rascunho_sem_texto: 'O texto deste rascunho não existe mais. Edite antes de enviar.',
  },
});
