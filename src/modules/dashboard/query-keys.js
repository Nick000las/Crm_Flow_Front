/**
 * @file Query keys do Início. As leituras que outro módulo mantém em dia ficam sob o prefixo dele: o
 * que invalida a tela de lá atualiza o painel daqui.
 */
import { inboxKeys } from '@/modules/atendimento/inbox/query-keys';
import { crmKeys } from '@/modules/crm/query-keys';

export const inicioKeys = {
  quadros: () => ['dashboard', 'quadros'],
  /** Sob as contagens, e não sob `listas()`, cujo cache é de rolagem infinita. */
  conversas: (filtro) => [...inboxKeys.contagens(), 'inicio', filtro],
  esfriando: (corpo) => [...crmKeys.leads(), 'inicio', corpo],
};
