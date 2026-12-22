/**
 * @file Os passos do roteiro do assistente com o estado de cada um; clicar abre o passo.
 */
import { CheckCircle2, Circle, CircleSlash } from 'lucide-react';

import { cn } from '@/lib/utils';

const VISUAL = Object.freeze({
  feito: { Icone: CheckCircle2, classe: 'text-success', rotulo: 'Feito' },
  pulado: { Icone: CircleSlash, classe: 'text-muted-foreground', rotulo: 'Pulado' },
  pendente: { Icone: Circle, classe: 'text-muted-foreground', rotulo: 'Pendente' },
});

/** @param {{ passos: import('../api/roteiro.api').Passo[], aberto: string, onAbrir: (alvo: string) => void }} props */
export function ListaDePassos({ passos, aberto, onAbrir }) {
  return (
    <nav aria-label="Passos do roteiro" data-tour="roteiro-passos">
      <ol className="flex flex-wrap gap-2">
        {passos.map(({ alvo, titulo, estado }) => {
          const { Icone, classe, rotulo } = VISUAL[estado] ?? VISUAL.pendente;

          return (
            <li key={alvo}>
              <button
                aria-label={`${titulo}: ${rotulo}`}
                aria-current={alvo === aberto ? 'step' : undefined}
                className={cn(
                  'flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
                  alvo === aberto
                    ? 'border-primary bg-primary/[0.05] font-medium'
                    : 'border-border bg-card hover:border-border-strong hover:bg-accent/60',
                )}
                onClick={() => onAbrir(alvo)}
                type="button"
              >
                <Icone aria-hidden="true" className={cn('size-4 shrink-0', classe)} />
                {titulo}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
