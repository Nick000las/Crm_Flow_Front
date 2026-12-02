/**
 * @file Cabeçalho padrão das telas autenticadas: trilha (ou sobretítulo), título, descrição e
 * ações. `PageTrail` também serve a cabeçalhos próprios, como o do quadro Kanban.
 */
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';

/**
 * Trilha "Pai › Atual" acima do título, para telas que nascem de outra (subpáginas e fluxos).
 *
 * @param {{ items: { label: string, to: string }[], current: string, className?: string }} props
 */
export function PageTrail({ items, current, className }) {
  return (
    <nav
      aria-label="Trilha"
      className={cn(
        'mb-1 flex min-w-0 items-center gap-1 text-xs text-muted-foreground',
        className,
      )}
    >
      {items.map((item) => (
        <span key={item.to} className="flex shrink-0 items-center gap-1">
          <Link
            to={item.to}
            className="rounded-sm outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {item.label}
          </Link>
          <ChevronRight className="size-3" aria-hidden="true" />
        </span>
      ))}
      <span className="truncate" aria-current="page">
        {current}
      </span>
    </nav>
  );
}

/**
 * @param {{
 *   eyebrow?: import('react').ReactNode,
 *   trail?: { label: string, to: string }[],
 *   title: import('react').ReactNode,
 *   description?: import('react').ReactNode,
 *   actions?: import('react').ReactNode,
 *   className?: string,
 * }} props `trail` substitui o `eyebrow` quando a tela tem uma tela-mãe.
 */
export function PageHeader({ eyebrow, trail, title, description, actions, className }) {
  return (
    <header
      className={cn(
        'theme-page-header mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6',
        className,
      )}
    >
      <div className="min-w-0">
        {trail ? (
          <PageTrail items={trail} current={typeof title === 'string' ? title : ''} />
        ) : (
          eyebrow && <p className="meta-label mb-1 text-muted-foreground">{eyebrow}</p>
        )}
        <h1 className="break-words text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {actions}
        </div>
      )}
    </header>
  );
}
