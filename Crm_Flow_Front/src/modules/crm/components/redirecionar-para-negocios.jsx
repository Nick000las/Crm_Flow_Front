/**
 * @file Rotas antigas do quadro (`/kanban/pipeline/:quadroRef[/leads/:leadId]`, `/crm/funil`)
 * levam a CRM › Negócios sem perder nada: o funil vira `?pipeline=`, e `search` e `state` (o foco
 * ao fechar a ficha, avisos) seguem como estavam. Notificações e destinos recentes já gravados
 * guardam o caminho antigo, e continuam abrindo.
 */
import { Navigate, useLocation, useParams } from 'react-router-dom';

import { destinoDaRotaAntiga } from '../lib/negocios-url';

export function RedirecionarParaNegocios() {
  const { quadroRef, leadId } = useParams();
  const { search, state } = useLocation();

  return <Navigate replace state={state} to={destinoDaRotaAntiga({ quadroRef, leadId, search })} />;
}
