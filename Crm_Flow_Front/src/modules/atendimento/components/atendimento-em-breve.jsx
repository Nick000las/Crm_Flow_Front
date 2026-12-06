/**
 * @file Estado vazio das telas do Atendimento que chegam na Sprint 1 (Inbox, Templates e seções
 * de Configurações). Um único texto para todas, para não divergir entre telas.
 */
import { EmptyState } from '@/components/empty-state';

/** @param {{ icon: import('lucide-react').LucideIcon }} props */
export function AtendimentoEmBreve({ icon }) {
  return <EmptyState icon={icon} title="Esta funcionalidade chega na Sprint 1" />;
}
