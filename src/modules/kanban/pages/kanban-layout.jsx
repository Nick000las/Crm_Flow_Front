/**
 * @file O socket vai pelo `Outlet`: o quadro comercial é do CRM, que não importa o Kanban.
 */
import './kanban.css';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Outlet } from 'react-router-dom';

import { notificacoesKeys } from '@/modules/notificacoes/query-keys';

import { KanbanConnectionStatus } from '../components/kanban-connection-status';
import { KanbanRealtimeProvider } from '../components/kanban-realtime-provider';
import { useKanbanConnection } from '../hooks/use-kanban-events';

const DEBOUNCE_NOTIFICACOES_MS = 500;

/** O socket vai pelo `Outlet`: o quadro comercial é do CRM, que não importa o Kanban. */
function ConteudoDoKanban() {
  const { socket } = useKanbanConnection();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) {
      return;
    }

    let timer = null;
    const atualizarSino = () => {
      if (timer) {
        return;
      }

      timer = window.setTimeout(() => {
        timer = null;
        queryClient.invalidateQueries({ queryKey: notificacoesKeys.all() });
      }, DEBOUNCE_NOTIFICACOES_MS);
    };

    socket.on('kanban:changed', atualizarSino);
    socket.on('quadro:changed', atualizarSino);

    return () => {
      window.clearTimeout(timer);
      socket.off('kanban:changed', atualizarSino);
      socket.off('quadro:changed', atualizarSino);
    };
  }, [queryClient, socket]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <KanbanConnectionStatus />
      <Outlet context={{ socket }} />
    </div>
  );
}

export default function KanbanLayout() {
  return (
    <KanbanRealtimeProvider>
      <ConteudoDoKanban />
    </KanbanRealtimeProvider>
  );
}
