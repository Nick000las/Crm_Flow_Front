/**
 * @file Renderiza member avatar, na área de Kanban, expondo os estados e eventos necessários à
 * interface.
 */
import { cn } from '@/lib/utils';

export function MemberAvatar({ name, className }) {
  const parts = (name || '?').trim().split(/\s+/u);
  const initials = `${parts[0][0] ?? '?'}${parts.length > 1 ? parts.at(-1)[0] : ''}`;

  return (
    <span className={cn('kb-member-avatar', className)} aria-hidden="true">
      {initials.toLocaleUpperCase('pt-BR')}
    </span>
  );
}
