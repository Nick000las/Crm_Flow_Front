/**
 * @file Os filtros da previsão: em uma linha na tela larga; no celular, atrás do botão "Filtros".
 */
import { useId, useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';

import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { useTelaEstreita } from '@/hooks/use-tela-estreita';
import { cn } from '@/lib/utils';

/**
 * @param {{ ativos?: number, comErro: boolean, children: import('react').ReactNode }} props
 *   `ativos`: quantos filtros saíram do padrão; `comErro`: abre sozinho, para o erro aparecer
 */
export function MolduraDosFiltros({ ativos = 0, comErro, children }) {
  const id = useId();
  const estreita = useTelaEstreita();
  const [aberta, setAberta] = useState(false);
  const mostrar = aberta || comErro;

  if (!estreita) {
    return <div data-tour="crm-forecast-filters">{children}</div>;
  }

  return (
    <div data-tour="crm-forecast-filters">
      <Button
        aria-controls={id}
        aria-expanded={mostrar}
        className="w-full justify-start"
        onClick={() => setAberta(!mostrar)}
        type="button"
        variant="outline"
      >
        <SlidersHorizontal aria-hidden="true" />
        Filtros
        {ativos > 0 && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {ativos} {ativos === 1 ? 'ativo' : 'ativos'}
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'ml-auto transition-transform duration-(--motion-duration-fast) motion-reduce:transition-none',
            mostrar && 'rotate-180',
          )}
        />
      </Button>
      <Recolhivel aberto={mostrar} id={id}>
        <div className="pt-3">{children}</div>
      </Recolhivel>
    </div>
  );
}
