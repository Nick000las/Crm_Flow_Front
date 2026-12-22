/**
 * @file Portão do módulo Assinaturas (M9.1): módulo contratado, DONO ou OPERADOR e, na sessão de
 * suporte, a concessão do DONO. Sem isso, volta ao painel.
 */
import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { PORTAO_ASSINATURAS } from '../lib/assinaturas';

export default function AssinaturasLayout() {
  const { user } = useAuth();

  return podeVer(PORTAO_ASSINATURAS, user) ? <Outlet /> : <Navigate replace to="/dashboard" />;
}
