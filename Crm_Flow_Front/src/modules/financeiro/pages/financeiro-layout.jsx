/**
 * @file Portão do financeiro (M7.1): o módulo contratado e o papel DONO (e, na sessão de suporte,
 * a concessão do DONO). Sem um deles, volta ao painel; o back recusa com 403 de qualquer forma (`MODULE_NOT_ENABLED` / `FORBIDDEN`).
 */
import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { MODULO_FINANCEIRO, PAPEIS_FINANCEIRO } from '../lib/financeiro';

export default function FinanceiroLayout() {
  const { user } = useAuth();

  if (
    !podeVer(
      { moduleKey: MODULO_FINANCEIRO, moduloSensivel: MODULO_FINANCEIRO, roles: PAPEIS_FINANCEIRO },
      user,
    )
  ) {
    return <Navigate replace to="/dashboard" />;
  }

  return <Outlet />;
}
