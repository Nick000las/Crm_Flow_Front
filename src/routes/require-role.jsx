/**
 * @file Portão de rota por módulo contratado, papel e feature flag. É só UX — esconde a
 * tela de quem não pode usá-la; o back valida de verdade com 403.
 */
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

/**
 * Portão de rota por módulo contratado, papel e feature flag. É só UX —
 * esconde a tela de quem não pode usá-la; o back valida de verdade com 403.
 *
 * @param {{
 *   moduleKey?: string,
 *   roles?: readonly string[],
 *   feature?: string | readonly string[],
 *   fallback: string,
 *   children: import('react').ReactNode,
 * }} props
 */
export function RequireRole({ moduleKey, roles, feature, fallback, children }) {
  const { user } = useAuth();

  if (!podeVer({ moduleKey, roles, feature }, user)) {
    return <Navigate to={fallback} replace />;
  }

  return children;
}
