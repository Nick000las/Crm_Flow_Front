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
  canais: () => ['atendimento', 'canais'],
  conhecimento: () => ['atendimento', 'conhecimento'],
  instrucoes: () => ['atendimento', 'configuracoes', 'instrucoes'],
  horario: () => ['atendimento', 'configuracoes', 'horario'],
  campos: () => ['atendimento', 'configuracoes', 'campos'],
  mensagensAutomaticas: () => ['atendimento', 'configuracoes', 'mensagens-automaticas'],
  esperaParaAgrupar: () => ['atendimento', 'configuracoes', 'espera-para-agrupar'],
  promessasProibidas: () => ['atendimento', 'configuracoes', 'promessas-proibidas'],
  catalogoDoSimulador: () => ['atendimento', 'simulador', 'catalogo'],
  usoIaTodos: () => ['atendimento', 'uso-ia'],
  usoIa: (mes) => ['atendimento', 'uso-ia', mes ?? 'atual'],
};
