/**
 * @file Portão das telas da agenda: sem módulo contratado, flag ou papel da equipe, leva ao painel.
 */
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';

import { podeVerATelaDaAgenda } from '../lib/acesso-da-agenda';

export function PortaoDaAgenda({ children }) {
  const { user } = useAuth();

  return podeVerATelaDaAgenda(user) ? children : <Navigate replace to="/dashboard" />;
}
