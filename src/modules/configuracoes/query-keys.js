/**
 * @file Fábrica de query keys do TanStack Query para a integração Google Calendar da conta.
 */
/** Fábrica das query keys de Configurações da conta. */
export const configuracoesKeys = {
  googleEstado: () => ['configuracoes', 'google-calendar', 'estado'],
  googleCalendarios: () => ['configuracoes', 'google-calendar', 'calendarios'],
  googleRecursos: () => ['configuracoes', 'google-calendar', 'recursos'],
};
