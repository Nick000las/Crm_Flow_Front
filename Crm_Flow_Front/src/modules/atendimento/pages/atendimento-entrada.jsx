/**
 * @file Redirecionamento raiz do módulo Atendimento (`/atendimento`) para a primeira página
 * visível ao usuário autenticado.
 */
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { modulosVisiveis } from '@/lib/modules-registry';

import { MODULO_ATENDIMENTO } from '../constants';

/** `/atendimento` leva à primeira página visível do módulo (o tenant pode ter só a flag da IA). */
export default function AtendimentoEntrada() {
  const { user } = useAuth();
  const destino =
    modulosVisiveis(user).find((modulo) => modulo.key === MODULO_ATENDIMENTO)?.pages[0]?.path ??
    '/dashboard';

  return <Navigate to={destino} replace />;
}
