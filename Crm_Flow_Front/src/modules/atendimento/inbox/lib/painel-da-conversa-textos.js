/**
 * @file Textos do painel lateral da conversa (S2-E03, INB-04). Termos do produto: "Funil" e
 * "Etapa". Cada bloco ensina o que fazer quando está vazio ou falhou.
 */
export const TEXTOS_PAINEL = Object.freeze({
  titulo: 'Painel da pessoa',
  abrir: 'Abrir painel da pessoa',
  fechar: 'Fechar painel da pessoa',
  tentarDeNovo: 'Tentar de novo',
  pessoa: Object.freeze({
    titulo: 'Pessoa',
    semTelefone: 'Sem telefone',
    abrirFicha: 'Abrir ficha',
    editar: 'Editar pessoa',
    salva: 'Dados da pessoa salvos.',
    conflito:
      'Outra pessoa alterou esta ficha. Os dados foram recarregados; confira e salve de novo.',
    carregandoCampos: 'Carregando campos…',
    erroAoCarregar: 'Não foi possível carregar os dados da pessoa.',
    verLinhaDoTempo: 'Ver histórico completo',
    semPessoaTitulo: 'Sem pessoa do CRM nesta conversa',
    semPessoaAjuda:
      'Ligue a conversa a uma pessoa pelo menu ⋯ → Vincular pessoa para ver etiquetas, negócios e agendamentos.',
  }),
  etiquetas: Object.freeze({
    titulo: 'Etiquetas da conversa',
    vazio: 'Nenhuma etiqueta nesta conversa.',
    vazioAjuda: 'Use o botão "Etiqueta" logo abaixo do cabeçalho para marcar.',
    ajudaEdicao: 'Só quem atende (dono e operadores) põe ou tira etiquetas.',
  }),
  pontuacao: Object.freeze({
    titulo: 'Pontuação da conversa',
    carregando: 'Carregando a pontuação…',
    erro: 'Não foi possível carregar a pontuação.',
    vazio: 'Ainda sem pontuação.',
    vazioAjuda: 'A nota aparece depois que a pessoa conversar com a empresa.',
    ajuda: 'Toque na nota para ver por que ela é essa. Serve só para priorizar quem atender.',
  }),
  oportunidades: Object.freeze({
    titulo: 'Oportunidades abertas',
    carregando: 'Carregando oportunidades…',
    erro: 'Não foi possível carregar as oportunidades.',
    vazio: 'Nenhuma oportunidade aberta.',
    vazioAjuda: 'Crie uma na ficha da pessoa, na aba Oportunidades.',
    abrirNegocio: 'Abrir negócio',
    funil: 'Funil',
    etapa: 'Etapa',
    semValor: 'Sem valor',
    orcamento: 'Orçamento',
    semOrcamento: 'Sem orçamento',
    maisNaFicha: (extras) =>
      extras === 1 ? '+1 oportunidade na ficha.' : `+${extras} oportunidades na ficha.`,
  }),
  agendamentos: Object.freeze({
    titulo: 'Próximos agendamentos',
    carregando: 'Carregando agendamentos…',
    erro: 'Não foi possível carregar os agendamentos.',
    vazio: 'Nenhum agendamento marcado.',
    vazioAjuda: 'Para marcar, abra a ficha e use a aba Agendamentos.',
    verTodos: 'Ver todos na ficha',
  }),
  /** S2-E02: o botão "Enviar anamnese" e a situação do último envio. */
  acoes: Object.freeze({
    titulo: 'Anamnese',
    ultima: 'Último envio',
    abrirDialogo: 'Enviar anamnese',
  }),
});
