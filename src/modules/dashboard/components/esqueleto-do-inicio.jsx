/**
 * @file Esqueleto do Início, com as medidas do painel pronto: a faixa de números e as duas colunas.
 */
import { LinhasSkeleton } from '@/components/loading-skeletons';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { TEXTOS_INICIO as T } from '../lib/inicio-textos';

const NUMEROS = [1, 2, 3, 4];

function PainelEmEspera({ linhas, className }) {
  return (
    <Card className={cn('overflow-hidden', className)} layout="plain">
      <div className="flex min-h-12 items-center justify-between gap-3 px-4 py-1.5">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="border-t border-border">
        <LinhasSkeleton label={T.carregando} linha="min-h-14 px-4 py-2" linhas={linhas} />
      </div>
    </Card>
  );
}

export function EsqueletoDoInicio() {
  return (
    <div className="@container mx-auto w-full max-w-painel">
      <div className="grid grid-cols-1 gap-4">
        <Card
          className="grid grid-cols-2 gap-px overflow-hidden bg-border @3xl:grid-cols-4"
          layout="plain"
        >
          {NUMEROS.map((numero) => (
            <div className="grid gap-1 bg-card p-4" key={numero}>
              <span className="flex h-4 items-center">
                <Skeleton className="h-3 w-24" />
              </span>
              <span className="flex h-8 items-center">
                <Skeleton className="h-6 w-10" />
              </span>
              <span className="flex h-4 items-center">
                <Skeleton className="h-3 w-28" />
              </span>
            </div>
          ))}
        </Card>
        <div className="grid grid-cols-1 items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_19rem] @6xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="grid min-w-0 grid-cols-1 gap-4 @6xl:grid-cols-2">
            <PainelEmEspera className="col-span-full" linhas={5} />
            <PainelEmEspera linhas={3} />
            <PainelEmEspera linhas={3} />
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-4">
            <PainelEmEspera linhas={3} />
            <PainelEmEspera linhas={3} />
          </div>
        </div>
      </div>
    </div>
  );
}
