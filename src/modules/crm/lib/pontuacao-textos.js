/**
 * @file Textos do Interesse (nota da conversa, S2-E06) no CRM: selo, tendência, explicação e a frase de
 * privacidade. Linguagem comum, sem jargão; "Interesse" (conversa) nunca se mistura com o
 * "Perfil" (regras do CRM).
 */
export const TEXTOS_PONTUACAO = Object.freeze({
  coluna: 'Interesse',
  titulo: 'Interesse',
  porQue: 'Por que esta nota?',
  porQueTitulo: 'Por que esta nota?',
  semExplicacao: 'Ainda não há detalhes desta nota.',
  explicacaoIntro: 'O que mais pesou na conversa:',
  carregando: 'Carregando o interesse…',
  erro: 'Não foi possível carregar o interesse deste lead.',
  tentarDeNovo: 'Tentar de novo',
  vazioTitulo: 'Ainda sem nota de interesse',
  vazioAjuda:
    'A nota aparece depois que o lead conversar com a empresa. Se o Interesse estiver desligado, ela também não aparece.',
  semPontuacao: 'Sem nota',
  filtroRotulo: 'Filtrar por interesse',
  filtroTodas: 'Todos os níveis de interesse',
  tendencia: Object.freeze({
    subiu: 'Subiu desde a última conversa',
    caiu: 'Caiu desde a última conversa',
    estavel: 'Estável desde a última conversa',
  }),
  lgpd: 'Serve só para a equipe priorizar quem atender. É informação: não decide nada sozinha e nunca é enviada ao cliente.',
  calculadoEm: (texto) => `Calculada em ${texto}`,
  pontos: (texto) => `${texto} pontos`,
});
