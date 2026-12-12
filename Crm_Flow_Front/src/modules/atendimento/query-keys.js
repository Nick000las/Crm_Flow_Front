/**
 * @file Fábrica de query keys do TanStack Query para o módulo Atendimento.
 */
/** Fábrica das query keys do Atendimento. */
export const atendimentoKeys = {
  all: () => ['atendimento'],
  inbox: () => ['atendimento', 'inbox'],
  templates: () => ['atendimento', 'templates'],
  camposDoTemplate: () => ['atendimento', 'templates', 'campos'],
  configuracoes: () => ['atendimento', 'configuracoes'],
  botConfiguracao: () => ['atendimento', 'configuracoes', 'bot'],
  persona: () => ['atendimento', 'configuracoes', 'persona'],
  prazoDeAprovacao: () => ['atendimento', 'configuracoes', 'prazo-aprovacao'],
  gatilhosDeEtapa: () => ['atendimento', 'configuracoes', 'gatilhos-de-etapa'],
  canais: () => ['atendimento', 'canais'],
  conhecimento: () => ['atendimento', 'conhecimento'],
  instrucoes: () => ['atendimento', 'configuracoes', 'instrucoes'],
  horario: () => ['atendimento', 'configuracoes', 'horario'],
  rotinasTodas: () => ['atendimento', 'configuracoes', 'rotinas'],
  rotinas: () => ['atendimento', 'configuracoes', 'rotinas', 'lista'],
  rotinaVersoes: (id) => ['atendimento', 'configuracoes', 'rotinas', 'versoes', id],
  modelosDeRotina: () => ['atendimento', 'configuracoes', 'rotinas', 'modelos'],
  ferramentasDoBot: () => ['atendimento', 'configuracoes', 'ferramentas'],
  ferramentasMetricas: () => ['atendimento', 'configuracoes', 'ferramentas', 'metricas'],
  autonomiaHistorico: () => ['atendimento', 'configuracoes', 'ferramentas', 'historico'],
  campos: () => ['atendimento', 'configuracoes', 'campos'],
  mensagensAutomaticas: () => ['atendimento', 'configuracoes', 'mensagens-automaticas'],
  esperaParaAgrupar: () => ['atendimento', 'configuracoes', 'espera-para-agrupar'],
  promessasProibidas: () => ['atendimento', 'configuracoes', 'promessas-proibidas'],
  politicasDoBot: () => ['atendimento', 'configuracoes', 'politicas'],
  catalogoDoSimulador: () => ['atendimento', 'simulador', 'catalogo'],
  usoIaTodos: () => ['atendimento', 'uso-ia'],
  usoIa: (mes) => ['atendimento', 'uso-ia', mes ?? 'atual'],
};
