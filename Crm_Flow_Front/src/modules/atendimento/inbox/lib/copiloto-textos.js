/** @file Textos do copiloto do atendente (S2-G01, S2-G02). Termos do produto, sem jargão. */
export const TEXTOS_COPILOTO = Object.freeze({
  sugerir: 'Sugerir resposta',
  sugerindo: 'Pensando…',
  melhorar: 'Melhorar texto',
  melhorando: 'Melhorando…',
  desfazer: 'Desfazer',
  dicaSugerir: 'Escreve um rascunho no campo. Nada é enviado: você lê, ajusta e envia.',
  dicaSugerirComTexto: 'Limpe o campo para pedir uma sugestão.',
  dicaMelhorar: 'Corrige e clareia o que você escreveu, sem mudar o sentido.',
  dicaMelhorarSemTexto: 'Escreva algo no campo para melhorar.',
  sugestaoPronta: 'Rascunho da IA no campo. Leia e ajuste antes de enviar.',
  melhoriaPronta: 'Texto melhorado. Confira antes de enviar.',
  resumo: Object.freeze({
    titulo: 'Resumo da conversa',
    botao: 'Resumir conversa',
    resumindo: 'Resumindo…',
    atualizar: 'Resumir de novo',
    ajuda: 'A IA lê as últimas mensagens e resume. Não grava na ficha da pessoa.',
    aviso: 'Resumo da IA. Confira na conversa antes de agir.',
  }),
  consulta: Object.freeze({
    abrir: 'Consultar a base',
    rotulo: 'Pergunta à base de conhecimento',
    placeholder: 'Ex.: qual o prazo de troca?',
    consultar: 'Consultar',
    consultando: 'Consultando…',
    ajuda: 'Só você vê. Nada é enviado ao cliente.',
    fontes: 'Fonte:',
    verFonte: 'Ver fonte',
    inserir: 'Inserir no campo',
    inserido: 'Texto no campo. Leia e ajuste antes de enviar.',
    descricaoDaFonte:
      'Os documentos usados na resposta. Aparecem só títulos e trechos curtos; o texto completo fica na base.',
  }),
  /** `motivo` do back quando não veio texto. */
  motivos: Object.freeze({
    sem_ia:
      'A IA está indisponível agora (limite do mês, ou o recurso está desligado). Escreva à mão.',
    falhou: 'Não foi possível usar a IA agora. Tente de novo em instantes ou escreva à mão.',
    sem_fala_do_cliente: 'O cliente ainda não escreveu nada em texto para responder.',
    fontes_divergentes:
      'Catálogo, regras ou documentos divergem sobre valor ou prazo. Confira a base antes de responder.',
    sem_fonte:
      'Não há valor ou prazo confirmado na base para esta pergunta. Responda você, ou ajuste o catálogo.',
    sem_sugestao: 'A IA não achou uma resposta segura para sugerir. Escreva à mão.',
    dados_sensiveis:
      'O texto tem dado sensível (CPF, cartão ou senha) e não vai à IA. Retire e tente de novo.',
    alterou_valores:
      'A IA mudou números do seu texto, então a melhoria foi descartada. Seu texto continua como está.',
    sem_mensagens: 'Ainda não há mensagens do cliente para resumir.',
    base_nao_cobre: 'A base de conhecimento não responde a essa pergunta.',
  }),
  motivoPadrao: 'Não foi possível usar a IA agora. Escreva à mão.',
  erro: 'Não foi possível falar com a IA',
});
