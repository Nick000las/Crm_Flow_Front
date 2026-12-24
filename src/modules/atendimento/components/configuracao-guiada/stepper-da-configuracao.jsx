/**
 * @file Indicador de passos da configuração guiada (S2-G10): lista ordenada acessível, com o passo
 * aberto em `aria-current="step"` e a situação sempre em texto (não só cor). Cada passo é um link.
 */
import { Check, Circle, SkipForward } from 'lucide-react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';

import { SITUACAO_DO_PASSO as S } from '../../lib/configuracao-guiada';
import { TEXTOS_GUIADA as T } from '../../lib/configuracao-guiada-textos';

const ICONE = Object.freeze({ [S.CONCLUIDO]: Check, [S.PULADO]: SkipForward });

/**
 * @param {{
 *   passos: { chave: string, indice: number, situacao: string }[],
 *   atual: string,
 *   caminhoDoPasso: (chave: string) => string,
 *   onIrPara?: (event: import('react').MouseEvent) => void,
 * }} props
 */
export function StepperDaConfiguracao({ passos, atual, caminhoDoPasso, onIrPara }) {
  return (
    <nav aria-label={T.navegacao}>
      <ol className="grid grid-cols-5 gap-1.5">
        {passos.map((passo) => {
          const aberto = passo.chave === atual;
          const Icone = ICONE[passo.situacao] ?? Circle;

          return (
            <li key={passo.chave}>
              <Link
                aria-current={aberto ? 'step' : undefined}
                className={cn(
                  'flex h-full items-start gap-2 rounded-lg border px-3 py-2 text-sm max-sm:min-h-11 max-sm:flex-col max-sm:items-center max-sm:gap-1 max-sm:px-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50',
                  aberto
                    ? 'border-primary/40 bg-surface-elevated font-medium text-foreground'
                    : 'border-border text-muted-foreground hover:bg-surface-elevated hover:text-foreground',
                )}
                onClick={onIrPara}
                to={caminhoDoPasso(passo.chave)}
              >
                <Icone
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 size-4 shrink-0',
                    passo.situacao === S.CONCLUIDO && 'text-success',
                  )}
                />
                <span className="grid min-w-0">
                  <span className="text-xs text-muted-foreground">{T.passo(passo.indice + 1)}</span>
                  <span className="break-words max-sm:sr-only">{T.passos[passo.chave].titulo}</span>
                  <span className="text-xs text-muted-foreground max-sm:sr-only">
                    {T.situacao[passo.situacao]}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
