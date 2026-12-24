/**
 * @file Primeiros passos do cadastro da agenda: o que já está pronto, o que falta e o atalho para a
 * aba do próximo passo. Some quando os três estão prontos.
 */
import { ArrowRight, Check } from 'lucide-react';

import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';
import { proximoPasso } from '../../lib/passos-do-cadastro';

const T = TEXTOS_CADASTRO.comecar;

/**
 * @param {{
 *   passos: { aba: string, feito: boolean }[],
 *   abaAtual: string,
 *   onIr: (aba: string) => void,
 * }} props `passos` vazio: ainda não se sabe, não mostra nada
 */
export function PrimeirosPassos({ passos, abaAtual, onIr }) {
  const proximo = proximoPasso(passos);

  return (
    // Sem margem: o espaço de baixo vai dentro, para sumir junto com o bloco.
    <Recolhivel aberto={Boolean(proximo)} className="mb-0">
      <div className="pb-4">
        <section
          aria-labelledby="agenda-primeiros-passos"
          className="grid gap-3 rounded-xl border border-info/25 bg-info/10 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold" id="agenda-primeiros-passos">
              {T.titulo}
            </h2>
            <p className="text-xs text-muted-foreground tabular-nums" role="status">
              {T.andamento(passos.filter(({ feito }) => feito).length, passos.length)}
            </p>
          </div>
          <ol className="grid gap-1 lg:grid-cols-3 lg:gap-2">
            {passos.map(({ aba, feito }, indice) => (
              <li key={aba}>
                <Button
                  aria-current={aba === proximo?.aba ? 'step' : undefined}
                  className="h-auto min-h-11 w-full justify-start gap-2.5 px-2 py-2 text-left whitespace-normal"
                  onClick={() => onIr(aba)}
                  type="button"
                  variant="ghost"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums transition-colors duration-(--motion-duration-fast)',
                      feito
                        ? 'border-success bg-success/15 text-success'
                        : 'border-border-strong bg-card text-foreground',
                    )}
                  >
                    {feito ? <Check className="flow-aparece size-3.5" /> : indice + 1}
                  </span>
                  <span
                    className={cn('min-w-0 text-sm font-normal', feito && 'text-muted-foreground')}
                  >
                    {T.passos[aba]}
                    {feito && <span className="sr-only"> ({T.pronto})</span>}
                  </span>
                </Button>
              </li>
            ))}
          </ol>
          {proximo && proximo.aba !== abaAtual && (
            <Button
              className="flow-aparece h-auto min-h-9 w-full whitespace-normal sm:w-fit"
              onClick={() => onIr(proximo.aba)}
              type="button"
            >
              {T.irPara(T.acoes[proximo.aba])}
              <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </section>
      </div>
    </Recolhivel>
  );
}
