/**
 * @file Entrada da rota `/agenda` (S2-B03): confere módulo contratado, flag e papel (sem eles a
 * rota some e leva ao painel) e carrega a tela sob demanda, com esqueleto enquanto isso.
 */
import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';

import { BoardSkeleton } from '@/components/loading-skeletons';
import { useAuth } from '@/hooks/useAuth';

import { podeVerATelaDaAgenda } from '../lib/acesso-da-agenda';

const AgendaPage = lazy(() => import('./agenda-page'));

export default function AgendaRoute() {
  const { user } = useAuth();

  if (!podeVerATelaDaAgenda(user)) {
    return <Navigate replace to="/dashboard" />;
  }

  return (
    <Suspense fallback={<BoardSkeleton columns={4} label="Carregando a agenda…" />}>
      <AgendaPage />
    </Suspense>
  );
}
