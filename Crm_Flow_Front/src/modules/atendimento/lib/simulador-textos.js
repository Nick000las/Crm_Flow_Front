/**
 * @file Catálogo de textos da seção Simulador das Configurações do Atendimento (S1-G06, TST-01).
 */
export const TEXTOS_SIMULADOR = Object.freeze({
  soGestao: 'Só o proprietário e a gestão da conta usam o simulador.',
  titulo: 'Conversa de teste',
  descricao: 'Escreva como se fosse o cliente e veja o que o bot faria.',
  semEfeito: 'Nada é enviado ao WhatsApp nem gravado no CRM.',
  semEfeitoDetalhe:
    'A base de conhecimento e a IA são as reais: cada mensagem de teste gasta IA e conta no uso do mês. Limite de 10 testes por minuto e 200 por dia.',
  conversa: 'Mensagens do teste',
  vazio: 'Nenhuma mensagem ainda. Comece com o que um cliente perguntaria.',
  cliente: 'Cliente (você)',
  bot: 'Bot',
  rascunho: 'Rascunho do bot (aguardaria aprovação)',
  avisoAoCliente: 'Bot (aviso que o cliente receberia)',
  respondendo: 'O bot está respondendo…',
  campo: 'Mensagem do cliente',
  campoAjuda: 'Enter envia; Shift + Enter quebra a linha.',
  enviar: 'Enviar',
  recomecar: 'Reiniciar',
  recomecarAjuda: 'Apaga esta conversa de teste e começa outra. Nada é gravado.',
  voltar: 'Voltar a este turno',
  voltarAjuda: 'Volta a conversa para antes desta mensagem, com o texto no campo para você mudar.',
  voltouAviso: 'A conversa voltou para antes desta mensagem. Mude o texto ou reenvie.',
  porQue: 'Por que o bot respondeu isso',
  porQueAjuda: 'Mostra de onde veio esta resposta simulada. Nada disto foi gravado.',
  usou: (fontes) => `Usou: ${fontes}.`,
  salvarComoCaso: 'Salvar como caso de teste',
  salvarComoCasoAjuda: 'Abre o formulário de caso já preenchido. Você confere e salva.',
  tentarDeNovo: 'Tentar de novo',
  modo: 'Modo do bot',
  modoAutopilot: 'Piloto automático',
  modoSombra: 'Sombra',
  modoSombraAjuda: 'No teste, o rascunho conta como aprovado nas mensagens seguintes.',
  falha: 'O teste não rodou',
  transbordo: 'Transbordo: o bot passaria a conversa para uma pessoa',
  transbordoDepois:
    'Depois do transbordo o bot real fica calado. Use "Voltar a este turno" para tentar outro caminho ou "Reiniciar" para um novo teste.',
  textoRetido: 'Texto que o modelo escreveu e o cliente não receberia',
  // Comportamento do bot (S2-G09)
  citando: 'Responderia citando',
  parte: (posicao, total) => `Bot (mensagem ${posicao} de ${total})`,
  aindaEstaAi: (minutos, texto) =>
    `Se o cliente parar aqui, depois de ${minutos} min o bot mandaria uma vez: "${texto}"`,
  ignorada: 'O bot não responderia a esta mensagem.',
  leadQuente: 'O bot marcaria um lead quente e avisaria a equipe (nada foi feito no teste).',
  anotariaDados: 'O bot anotaria dados do cliente (nada foi gravado no teste).',
  aplicariaTags: (tags) =>
    `O bot aplicaria as tags: ${tags.join(', ')} (nada foi gravado no teste).`,
  espera: (tempo) =>
    `Muitos testes seguidos no simulador. Tente de novo em ${tempo}. O limite é por empresa.`,
  motivos: Object.freeze({
    decisao_do_modelo: 'O assistente decidiu chamar uma pessoa.',
    resposta_invalida: 'A IA devolveu uma resposta inválida.',
    sem_ia: 'A IA não está disponível.',
    ia_falhou: 'A IA falhou ao responder.',
    sem_informacao: 'Falta informação na base de conhecimento para responder.',
    promessa_proibida: 'A resposta teria uma promessa que o bot não pode fazer.',
    preco_fora_do_catalogo: 'A resposta citava um preço fora do catálogo e da base.',
    pedido_do_cliente: 'O cliente pediu para falar com uma pessoa.',
    palavra_de_risco: 'A mensagem tem uma palavra de risco.',
    assunto_do_dono: 'O assunto está na sua lista de transbordo.',
    acao_bloqueada:
      'O cliente pediu (ou a resposta tocaria) algo que está em "Bloqueado" na Autonomia: o bot passa a conversa para a equipe.',
    afirmacao_sem_fonte: 'A resposta citava valor, prazo ou item sem fonte.',
    divergencia_de_fontes: 'As fontes divergem; a equipe decide.',
    pagamento_confirmado:
      'A resposta confirmaria um pagamento, e isso só a equipe faz (promessa proibida).',
    prazo_garantido: 'A resposta garantiria um prazo (promessa proibida).',
    desconto: 'A resposta ofereceria um desconto que não está previsto (promessa proibida).',
    reembolso: 'A resposta prometeria reembolso (promessa proibida).',
    gratuidade: 'A resposta ofereceria algo de graça (promessa proibida).',
    resultado_garantido: 'A resposta garantiria um resultado (promessa proibida).',
    contexto_indisponivel: 'As informações do negócio estavam indisponíveis.',
    limite_de_respostas: 'Muitas respostas do bot em pouco tempo.',
    etapa_parar_bot: 'O card está numa etapa que para o bot.',
    irritacao_do_cliente: 'O cliente parece irritado; uma pessoa assume a conversa.',
  }),
  ferramentaPedida: (nome, situacao, codigo) => {
    // S3-F05: a recusa do roteiro de retenção não é uma regra barrando, é o bot oferecendo remarcar.
    if (codigo === 'retencao_oferecida') {
      return `O bot pediria: ${nome} (antes de cancelar, ofereceria remarcar). Nada foi executado no teste.`;
    }

    const quando = {
      executaria: 'faria sozinho',
      sugerida: 'só como sugestão, para uma pessoa aprovar',
      recusada: 'seria recusada pelas regras',
    }[situacao];

    return `O bot pediria: ${nome}${quando ? ` (${quando})` : ''}. Nada foi executado no teste.`;
  },
  cenarios: Object.freeze({
    titulo: 'Começar de um cenário',
    ajuda:
      'Escolha uma situação comum. A primeira mensagem do cliente vai para o campo; você envia e o bot responde. Depois vem a próxima, um turno de cada vez.',
    segmento: 'Segmento',
    usar: 'Usar este cenário',
    trocaAviso: 'Escolher um cenário troca a conversa de teste atual.',
    andamento: (posicao, total) => `Cenário: mensagem ${posicao} de ${total}`,
    proxima:
      'A próxima mensagem do cenário já está no campo. Mude se quiser seguir por outro caminho.',
    fim: 'Fim do cenário. Escreva mais mensagens ou volte a um turno para tentar outro caminho.',
    sair: 'Parar o cenário',
  }),
  ferramentas: 'Ferramentas',
  motivoDesconhecido: 'O bot não deve responder este caso sozinho.',
  catalogo: Object.freeze({
    titulo: 'Catálogo usado no teste',
    carregando: 'Carregando o catálogo…',
    enviando: (total) =>
      total === 1 ? '1 item ativo vai no teste.' : `${total} itens ativos vão no teste.`,
    truncado: (total) => `Só os primeiros ${total} itens ativos vão no teste.`,
    vazio: 'Nenhum item ativo: o teste roda sem preços.',
    indisponivel: 'Catálogo não disponível para a sua empresa: o teste roda sem preços.',
    erro: 'Não foi possível carregar o catálogo: o teste roda sem preços.',
  }),
  uso: Object.freeze({
    titulo: 'Custo estimado de IA',
    carregando: 'Carregando o uso do mês…',
    mes: 'Gasto no mês',
    teto: 'Teto do mês',
    ajuda:
      'Valor da empresa no mês, com o bot e os testes. O simulador não informa o custo de cada resposta.',
    erro: 'Não foi possível carregar o uso do mês.',
    detalhes: 'Ver uso de IA',
  }),
});
