/**
 * @file As faixas "Ganhou" e "Perdeu" no rodapé do quadro (S2-014): só aparecem enquanto um card
 * é arrastado, ficam por cima do quadro (dentro da área do arraste) e são destinos do dnd-kit, então
 * também funcionam pelo teclado (alça do card) e no toque (alça do card).
 */
import { useDndContext, useDroppable } from '@dnd-kit/core';
import { Check, X } from 'lucide-react';

import { cn } from '@/lib/utils';

import { idDaFaixa } from '../../lib/ganhou-perdeu';

const ESTILOS = Object.freeze({
  ganhou: {
    Icone: Check,
    base: 'border-success/45 bg-success/12 text-success',
    sobre: 'border-success bg-success/25 text-success ring-2 ring-success/40',
  },
  perdeu: {
    Icone: X,
    base: 'border-destructive/45 bg-destructive/12 text-destructive',
    sobre: 'border-destructive bg-destructive/25 text-destructive ring-2 ring-destructive/40',
  },
});

function Faixa({ tipo, rotulo, coluna }) {
  const { isOver, setNodeRef } = useDroppable({
    id: idDaFaixa(tipo),
    data: { faixa: tipo, coluna, nome: rotulo },
  });
  const { Icone, base, sobre } = ESTILOS[tipo];

  return (
    <div
      className={cn(
        'flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm font-semibold transition-[background-color,border-color,box-shadow] duration-(--motion-duration-fast) motion-reduce:transition-none',
        isOver ? sobre : base,
      )}
      data-faixa={tipo}
      ref={setNodeRef}
    >
      <Icone aria-hidden="true" className="size-4.5" />
      {rotulo}
      <span className="sr-only">: solte aqui para ir para {coluna.nome}</span>
    </div>
  );
}

/**
 * Montado só durante o arraste. Fica dentro da área do arraste (`data-drag-boundary`): fora dela o
 * card não chegaria.
 *
 * @param {{
 *   faixas: { tipo: import('../../lib/ganhou-perdeu').TipoDaFaixa, rotulo: string, coluna: import('../../api/quadro.api').ColunaQuadro }[],
 *   visivel: boolean,
 * }} props `visivel`: só durante o arraste. As faixas ficam montadas (invisíveis) para o dnd-kit
 *   já tê-las medido quando o arraste começa, inclusive o do teclado
 */
export function FaixasGanhouPerdeu({ faixas, visivel }) {
  const { measureDroppableContainers } = useDndContext();

  if (faixas.length === 0) {
    return null;
  }

  return (
    <div
      aria-hidden={!visivel}
      className={cn(
        'pointer-events-none absolute inset-x-4 bottom-4 z-20 mx-auto max-w-3xl transition-[opacity,translate,visibility] duration-(--motion-duration-fast) motion-reduce:transition-none',
        visivel ? 'translate-y-0 opacity-100' : 'invisible translate-y-4 opacity-0',
      )}
      data-testid="faixas-ganhou-perdeu"
      onTransitionEnd={(event) => {
        // O dnd-kit mede os destinos no início do arraste, com as faixas ainda deslizando: sem
        // medir de novo, a área de soltar ficaria alguns pixels abaixo do que se vê.
        if (visivel && event.target === event.currentTarget && event.propertyName === 'translate') {
          measureDroppableContainers(faixas.map(({ tipo }) => idDaFaixa(tipo)));
        }
      }}
    >
      <div
        className={cn(
          'flex gap-3 rounded-2xl border border-border bg-card/95 p-2.5 shadow-xl backdrop-blur-md',
          // Enquanto some, não segura o clique nos cards de baixo.
          visivel && 'pointer-events-auto',
        )}
      >
        {faixas.map((faixa) => (
          <div className="flex flex-1" key={faixa.tipo}>
            <Faixa {...faixa} />
          </div>
        ))}
      </div>
    </div>
  );
}
