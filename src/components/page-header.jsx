/**
 * @file Cabeçalho padrão das telas autenticadas: trilha (ou sobretítulo), título, descrição e
 * ações. `PageTrail` também serve a cabeçalhos próprios, como o do quadro Kanban.
 */
import { useContext } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { TextoCortado } from '@/components/texto-cortado';
import { cn } from '@/lib/utils';

import { PageHeaderEmbutido } from './page-header-contexto';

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
            className="relative rounded-sm outline-none transition-colors pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {item.label}
          </Link>
          <ChevronRight className="size-3" aria-hidden="true" />
        </span>
      ))}
      <TextoCortado className="truncate" aria-current="page">
        {current}
      </TextoCortado>
    </nav>
  );
}

/**
 * As ações descem para a linha de baixo quando não sobram 20rem para o título. Vale a largura do
 * cabeçalho, não a da janela: o menu lateral e o zoom também apertam.
 */
const BLOCO_DO_TITULO = 'min-w-0 flex-1 basis-80';
const BLOCO_DAS_ACOES = 'flex min-w-0 flex-wrap items-center gap-2 max-sm:w-full';

/**
 * @param {{
 *   eyebrow?: import('react').ReactNode,
 *   trail?: { label: string, to: string }[],
 *   title: import('react').ReactNode,
 *   description?: import('react').ReactNode,
 *   actions?: import('react').ReactNode,
 *   className?: string,
 * }} props Dentro de `PageHeaderEmbutido` vira título de seção. `trail` substitui o `eyebrow` quando a tela tem uma tela-mãe.
 */
export function PageHeader({ eyebrow, trail, title, description, actions, className }) {
  const embutido = useContext(PageHeaderEmbutido);

  if (embutido) {
    return (
      <header
        className={cn('mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3', className)}
      >
        <div className={cn(BLOCO_DO_TITULO, 'grid grid-cols-1 gap-1')}>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {description && (
            <p className="max-w-3xl text-sm text-pretty text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className={BLOCO_DAS_ACOES}>{actions}</div>}
      </header>
    );
  }

  return (
    <header
      className={cn(
        'theme-page-header mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 [@media(max-height:500px)]:mb-4 [@media(max-height:500px)]:gap-y-2',
        className,
      )}
    >
      <div className={BLOCO_DO_TITULO}>
        {trail ? (
          <PageTrail items={trail} current={typeof title === 'string' ? title : ''} />
        ) : (
          eyebrow && <p className="meta-label mb-1 text-muted-foreground">{eyebrow}</p>
        )}
        <h1 className="break-words text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-3xl text-sm text-pretty leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className={BLOCO_DAS_ACOES}>{actions}</div>}
    </header>
  );
}
