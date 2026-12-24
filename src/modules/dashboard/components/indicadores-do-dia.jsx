/**
 * @file Faixa de números do dia no topo do Início; cada um abre a lista que ele conta.
 */
import { Link } from 'react-router-dom';

import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { TEXTOS_INICIO as T } from '../lib/inicio-textos';

/**
 * @typedef {{
 *   chave: string,
 *   rotulo: string,
 *   detalhe?: string,
 *   valor: number | undefined,
 *   carregando: boolean,
 *   icone: import('lucide-react').LucideIcon,
 *   to: string,
 *   alerta?: boolean,
 * }} Indicador `valor` indefinido = não carregou; `alerta` destaca quando há algo a resolver
 *
 * @param {{ itens: Indicador[] }} props
 */
export function IndicadoresDoDia({ itens }) {
  return (
    <Card
      aria-label={T.resumo}
      as="nav"
      // O fundo aparece no vão de 1px e desenha as divisórias em qualquer número de colunas.
      className="grid grid-cols-2 gap-px overflow-hidden bg-border @3xl:auto-cols-fr @3xl:grid-flow-col @3xl:grid-cols-none"
      layout="plain"
    >
      {itens.map(({ chave, rotulo, detalhe, valor, carregando, icone: Icone, to, alerta }) => (
        <Link
          className="group flex min-w-0 items-start justify-between gap-3 bg-card p-4 outline-none last:odd:col-span-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset @3xl:last:odd:col-span-1"
          key={chave}
          to={to}
        >
          <span className="grid min-w-0 gap-1">
            <span className="text-xs font-medium text-muted-foreground transition-colors duration-(--motion-duration-fast) group-hover:text-foreground">
              {rotulo}
            </span>
            {carregando ? (
              <span className="flex h-8 items-center">
                <Skeleton className="h-6 w-10" />
              </span>
            ) : (
              <TrocaDeConteudo chave={valor ?? 'sem-valor'}>
                <span className="text-2xl font-semibold tracking-tight tabular-nums">
                  {valor ?? '—'}
                </span>
              </TrocaDeConteudo>
            )}
            <span className="min-h-4 text-xs text-muted-foreground">
              {!carregando && detalhe && <span className="flow-aparece">{detalhe}</span>}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-lg transition-colors duration-(--motion-duration-fast) max-sm:hidden',
              alerta && valor > 0
                ? 'bg-warning/15 text-warning-foreground dark:text-warning'
                : 'bg-primary/10 text-primary',
            )}
          >
            <Icone className="size-4" />
          </span>
        </Link>
      ))}
    </Card>
  );
}
