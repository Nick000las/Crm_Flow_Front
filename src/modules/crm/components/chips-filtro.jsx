/**
 * @file Filtros aplicados, um chip por filtro, abaixo da toolbar. Chip apontado pelo back num
 * 400 (`filtros.<chave>`) fica destacado — caso típico: view salva com um campo que depois foi
 * desligado.
 */
import { X } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';
import { Button } from '@/components/ui/button';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';

/**
 * Filtros aplicados, um chip por filtro, abaixo da toolbar. Chip apontado
 * pelo back num 400 (`filtros.<chave>`) fica destacado — caso típico: view
 * salva com um campo que depois foi desligado.
 *
 * @param {{
 *   chips: ReturnType<typeof import('../lib/filtro').chipsDoFiltro>,
 *   chavesComErro: Set<string>,
 *   onRemover: (chip: { remover: () => object }) => void,
 *   onLimpar: () => void,
 * }} props
 */
export function ChipsFiltro({ chips, chavesComErro, onRemover, onLimpar }) {
  const temChips = chips.length > 0;
  const estavaSemChips = useEsperou(!temChips);

  // Fica montado sem filtro (e sem margem), para o último chip conseguir sair.
  return (
    <AlturaNaTroca chave={chips.length} className="flow-root">
      <div className={cn('relative', temChips && 'mb-4 flex flex-wrap items-center gap-1.5')}>
        <ul aria-label={temChips ? 'Filtros aplicados' : undefined} className="contents">
          <PresencaDeItens>
            {chips.map((chip) => {
              const comErro = chip.chave !== undefined && chavesComErro.has(chip.chave);

              return (
                <ItemPresente
                  as="li"
                  className={cn(
                    'inline-flex items-center gap-1 border px-2 py-1 text-xs',
                    comErro ? 'border-destructive text-destructive' : 'border-border',
                  )}
                  deslocar={false}
                  key={chip.id}
                >
                  {comErro && <span className="sr-only">Com erro: </span>}
                  {chip.texto}
                  <button
                    aria-label={`Remover filtro: ${chip.texto}`}
                    className="text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                    onClick={() => onRemover(chip)}
                    type="button"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </ItemPresente>
              );
            })}
          </PresencaDeItens>
        </ul>
        {temChips && (
          <Button
            className={cn('h-7 px-2 text-xs', estavaSemChips && 'flow-aparece')}
            onClick={onLimpar}
            variant="ghost"
          >
            Limpar tudo
          </Button>
        )}
      </div>
    </AlturaNaTroca>
  );
}
