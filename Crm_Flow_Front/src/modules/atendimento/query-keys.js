/**
 * @file Fábrica de query keys do TanStack Query para o módulo Atendimento.
 */
/** Fábrica das query keys do Atendimento. */
export const atendimentoKeys = {
  all: () => ['atendimento'],
  inbox: () => ['atendimento', 'inbox'],
  templates: () => ['atendimento', 'templates'],
  configuracoes: () => ['atendimento', 'configuracoes'],
  botConfiguracao: () => ['atendimento', 'configuracoes', 'bot'],
  persona: () => ['atendimento', 'configuracoes', 'persona'],
  canais: () => ['atendimento', 'canais'],
  conhecimento: () => ['atendimento', 'conhecimento'],
  instrucoes: () => ['atendimento', 'configuracoes', 'instrucoes'],
  usoIa: (mes) => ['atendimento', 'uso-ia', mes ?? 'atual'],
};
