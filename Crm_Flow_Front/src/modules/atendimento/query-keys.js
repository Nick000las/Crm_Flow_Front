/**
 * @file Fábrica de query keys do TanStack Query para o módulo Atendimento.
 */
/** Fábrica das query keys do Atendimento. */
export const atendimentoKeys = {
  all: () => ['atendimento'],
  inbox: () => ['atendimento', 'inbox'],
  templates: () => ['atendimento', 'templates'],
  configuracoes: () => ['atendimento', 'configuracoes'],
  canais: () => ['atendimento', 'canais'],
  usoIa: (mes) => ['atendimento', 'uso-ia', mes ?? 'atual'],
};
