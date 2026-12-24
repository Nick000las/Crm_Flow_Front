/**
 * @file `1 Arquivo · 2 Mapear · 3 Revisar · 4 Processar`. Informativo: a navegação entre passos
 * é pelos botões de cada um.
 */
import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

import { PASSOS } from '../lib/importacao';

/**
 * `1 Arquivo · 2 Mapear · 3 Revisar · 4 Processar`. Informativo: a
 * navegação entre passos é pelos botões de cada um.
 *
 * @param {{ atual: string }} props
 */
export function ImportacaoPassos({ atual }) {
  const indiceAtual = PASSOS.findIndex((passo) => passo.id === atual);

  return (
    <ol
      aria-label="Etapas da importação"
      data-tour="crm-import-steps"
      className="mb-6 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:flex sm:items-center sm:gap-x-0"
    >
      {PASSOS.map((passo, indice) => {
        const ativo = indice === indiceAtual;
        const feito = indice < indiceAtual;

        return (
          <li
            aria-current={ativo ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2',
              indice > 0 && 'sm:flex-1',
              ativo ? 'font-medium text-foreground' : 'text-muted-foreground',
            )}
            key={passo.id}
          >
            {indice > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'mx-2 hidden h-px min-w-6 flex-1 sm:block',
                  feito || ativo ? 'bg-primary/50' : 'bg-border',
                )}
              />
            )}
            <span
              className={cn(
                'grid size-6 place-items-center rounded-full border text-xs font-medium tabular-nums',
                'transition-colors duration-(--motion-duration-standard)',
                ativo && 'border-primary bg-primary text-primary-foreground',
                feito && 'border-primary/30 bg-primary/10 text-primary',
                !ativo && !feito && 'border-border bg-card',
              )}
            >
              {feito ? <Check className="size-3.5" aria-hidden="true" /> : indice + 1}
            </span>
            {passo.rotulo}
            {feito && <span className="sr-only">(concluída)</span>}
          </li>
        );
      })}
    </ol>
  );
}
