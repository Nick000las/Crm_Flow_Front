/**
 * @file Moldura dos painéis do Início: título com o atalho para a tela do módulo e a lista, que abre e
 * fecha junto com o estado vazio.
 */
import { useId } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import { TEXTOS_INICIO as T } from '../lib/inicio-textos';

/** A divisória vai dentro da linha: numa margem ou borda do item, ela não fecharia junto. */
const LINHA = 'flex min-h-14 items-center gap-3 border-t border-border px-4 py-2';

/**
 * @param {{
 *   titulo: string,
 *   icone: import('lucide-react').LucideIcon,
 *   acao?: { to: string, rotulo: string } | null,
 *   leitura: import('../hooks/use-painel-do-dia').EstadoDaLeitura,
 *   ids: string[],
 *   vazio: import('react').ReactNode,
 *   linhasEmEspera?: number,
 *   listaClassName?: string,
 *   className?: string,
 *   children: import('react').ReactNode,
 * }} props `children`: um `ItemDoPainel` por id
 */
export function Painel({
  titulo,
  icone: Icone,
  acao,
  leitura,
  ids,
  vazio,
  linhasEmEspera = 3,
  listaClassName,
  className,
  children,
}) {
  const idTitulo = useId();
  const semItens = ids.length === 0;

  return (
    <Card
      aria-labelledby={idTitulo}
      as="section"
      className={cn('@container overflow-hidden', className)}
      layout="plain"
    >
      <div className="flex min-h-12 items-center justify-between gap-3 py-1.5 pr-2 pl-4">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold" id={idTitulo}>
          <Icone aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 wrap-anywhere">{titulo}</span>
        </h2>
        {acao && (
          <Link
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'group shrink-0 text-muted-foreground',
            )}
            to={acao.to}
          >
            {acao.rotulo}
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-(--motion-duration-fast) group-hover:translate-x-0.5"
            />
          </Link>
        )}
      </div>

      <AsyncContent
        loading={leitura.carregando}
        skeleton={
          <div className="border-t border-border">
            <LinhasSkeleton
              label={T.carregando}
              linha="min-h-14 px-4 py-2"
              linhas={linhasEmEspera}
            />
          </div>
        }
      >
        <Recolhivel aberto={Boolean(leitura.erro)}>
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm text-muted-foreground"
            role="alert"
          >
            {T.erro}
            <Button onClick={leitura.recarregar} size="sm" type="button" variant="outline">
              {T.tentarDeNovo}
            </Button>
          </div>
        </Recolhivel>
        <Recolhivel aberto={semItens && !leitura.erro}>
          <div className="border-t border-border px-4 py-3.5 text-sm text-muted-foreground">
            {vazio}
          </div>
        </Recolhivel>
        <ul className={listaClassName}>
          <ListaRecolhivel ids={ids}>{children}</ListaRecolhivel>
        </ul>
      </AsyncContent>
    </Card>
  );
}

/** Uma linha; com `to`, ela inteira é o link. @param {{ to?: string, className?: string }} props */
export function ItemDoPainel({ to, className, children }) {
  return (
    <ItemRecolhivel as="li" className="min-w-0">
      {to ? (
        <Link
          className={cn(
            LINHA,
            'outline-none transition-colors duration-(--motion-duration-fast) hover:bg-accent/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
            className,
          )}
          to={to}
        >
          {children}
        </Link>
      ) : (
        <div className={cn(LINHA, className)}>{children}</div>
      )}
    </ItemRecolhivel>
  );
}
