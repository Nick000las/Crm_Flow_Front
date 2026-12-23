/**
 * @file Renderiza o aviso discreto de indisponibilidade do tempo real no Kanban. Estados
 * transitórios (`connecting`, `reconnecting`) ocorrem em segundo plano sem poluir o quadro.
 */
import { Presenca } from '@/components/motion/presenca';

import { useKanbanConnection } from '../hooks/use-kanban-events';

export function KanbanConnectionStatus() {
  const { status } = useKanbanConnection();

  return (
    <Presenca
      as="p"
      className="kb-connection-status"
      data-status="unavailable"
      deslocar={false}
      role="status"
      visivel={status === 'unavailable'}
    >
      <span aria-hidden="true" /> Tempo real indisponível
    </Presenca>
  );
}
