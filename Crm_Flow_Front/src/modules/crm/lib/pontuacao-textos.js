/**
 * @file Textos da Pontuação da conversa (S2-E06) no CRM: selo, tendência, explicação e a frase de
 * privacidade. Linguagem comum, sem jargão; "Pontuação da conversa" nunca se mistura com o
 * "Lead score" manual.
 */
export const TEXTOS_PONTUACAO = Object.freeze({
  coluna: 'Pontuação',
  titulo: 'Pontuação da conversa',
  porQue: 'Por que esta nota?',
  porQueTitulo: 'Por que esta nota?',
  semExplicacao: 'Ainda não há detalhes desta nota.',
  explicacaoIntro: 'O que mais pesou na conversa:',
  carregando: 'Carregando a pontuação…',
  erro: 'Não foi possível carregar a pontuação desta pessoa.',
  tentarDeNovo: 'Tentar de novo',
  vazioTitulo: 'Ainda sem pontuação',
  vazioAjuda:
    'A nota aparece depois que a pessoa conversar com a empresa. Se a pontuação estiver desligada, ela também não aparece.',
  semPontuacao: 'Sem pontuação',
  filtroRotulo: 'Filtrar por pontuação',
  filtroTodas: 'Todas as pontuações',
  tendencia: Object.freeze({
    subiu: 'Subiu desde a última conversa',
    caiu: 'Caiu desde a última conversa',
    estavel: 'Estável desde a última conversa',
  }),
  lgpd: 'Serve só para a equipe priorizar quem atender. É informação: não decide nada sozinha e nunca é enviada ao cliente.',
  calculadoEm: (texto) => `Calculada em ${texto}`,
  pontos: (texto) => `${texto} pontos`,
});
