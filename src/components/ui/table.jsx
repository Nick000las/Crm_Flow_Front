/**
 * @file Peças de tabela. Com `modelo` (`lib/colunas-da-tabela.js`), a largura das colunas e a altura
 * das linhas vêm da definição, nunca do conteúdo: é o que mantém o esqueleto, a tabela pronta e a
 * vazia alinhados.
 */
import { createContext, use, useEffect, useRef, useState } from 'react';

import { TextoCortado } from '@/components/texto-cortado';
import { Skeleton } from '@/components/ui/skeleton';
import { classesDaColuna, largurasDasColunas } from '@/lib/colunas-da-tabela';
import { cn } from '@/lib/utils';

/** O que não cabe na coluna é cortado, só onde a linha é mesmo de tabela (no cartão, quebra). Botão não leva "…". */
const CORTE = {
  sempre: 'overflow-hidden text-ellipsis has-[button]:text-clip',
  sm: 'sm:overflow-hidden sm:text-ellipsis sm:has-[button]:text-clip',
  md: 'md:overflow-hidden md:text-ellipsis md:has-[button]:text-clip',
  lg: 'lg:overflow-hidden lg:text-ellipsis lg:has-[button]:text-clip',
  conteiner: '@3xl:overflow-hidden @3xl:text-ellipsis @3xl:has-[button]:text-clip',
};
const COLUNA_DESDE = { sm: 'hidden sm:table-column', md: 'hidden md:table-column' };

const CorteContext = createContext('');

/** Só quando a tabela passa da largura: aí o teclado precisa alcançar a caixa para rolar. */
function useRolagemHorizontal() {
  const ref = useRef(null);
  const [rola, setRola] = useState(false);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const caixa = ref.current;
    const observador = new ResizeObserver(() => setRola(caixa.scrollWidth > caixa.clientWidth + 1));

    observador.observe(caixa);
    observador.observe(caixa.firstElementChild);

    return () => observador.disconnect();
  }, []);

  return { ref, rola };
}

/**
 * @param {{ modelo?: import('@/lib/colunas-da-tabela').ModeloDaTabela, caber?: boolean }} props
 *   `caber`: as colunas se ajustam à caixa, sem rolar de lado (tabela sem linhas)
 */
function Table({ className, modelo, caber = false, children, ...props }) {
  const { ref, rola } = useRolagemHorizontal();

  return (
    <div
      ref={ref}
      data-slot="table-container"
      tabIndex={rola ? 0 : undefined}
      className={cn(
        'relative w-full overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset',
        modelo && '@container',
      )}
    >
      <table
        data-slot="table"
        className={cn(
          'w-full caption-bottom text-sm',
          modelo && 'table-fixed',
          modelo?.linha,
          className,
        )}
        {...props}
      >
        {modelo && <LargurasDasColunas caber={caber} colunas={modelo.colunas} />}
        <CorteContext value={modelo ? CORTE[modelo.cartoes?.ate ?? 'sempre'] : ''}>
          {children}
        </CorteContext>
      </table>
    </div>
  );
}

function LargurasDasColunas({ colunas, caber }) {
  const larguras = largurasDasColunas(colunas, { caber });

  return (
    <colgroup>
      {colunas.map(({ id, desde }, indice) => (
        <col className={COLUNA_DESDE[desde]} key={id} style={{ width: larguras[indice] }} />
      ))}
    </colgroup>
  );
}

function TituloDaColuna({ rotulo, soLeitor }) {
  if (soLeitor) {
    return <span className="sr-only">{rotulo}</span>;
  }

  return rotulo ? (
    <TextoCortado className="block truncate">{rotulo}</TextoCortado>
  ) : (
    <Skeleton className="inline-block h-3 w-3/5 align-middle" />
  );
}

/**
 * A linha de títulos do `modelo`. `titulo(coluna)` troca o conteúdo de uma coluna (ordenar, marcar
 * todos) e `propsDoTitulo(coluna)` acrescenta atributos; sem retorno, vale o rótulo.
 *
 * @param {{
 *   modelo: import('@/lib/colunas-da-tabela').ModeloDaTabela,
 *   titulo?: (coluna: import('@/lib/colunas-da-tabela').ColunaDaTabela) => import('react').ReactNode,
 *   propsDoTitulo?: (coluna: import('@/lib/colunas-da-tabela').ColunaDaTabela) => object | undefined,
 *   className?: string,
 * }} props
 */
function TableColumnsHeader({ modelo, titulo, propsDoTitulo, className }) {
  return (
    <TableHeader className={className}>
      <TableRow>
        {modelo.colunas.map((coluna) => (
          <TableHead
            className={cn(classesDaColuna(coluna), coluna.classe)}
            key={coluna.id}
            scope="col"
            {...propsDoTitulo?.(coluna)}
          >
            {titulo?.(coluna) || <TituloDaColuna {...coluna} />}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

function TableHeader({ className, ...props }) {
  return <thead data-slot="table-header" className={cn('[&_tr]:border-b', className)} {...props} />;
}

function TableBody({ className, ...props }) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn('border-t bg-muted/50 font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }) {
  return (
    <tr
      data-slot="table-row"
      data-interactive={typeof props.onClick === 'function' || undefined}
      className={cn(
        'border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted',
        className,
      )}
      {...props}
    />
  );
}

function TableHead({ className, ...props }) {
  const corte = use(CorteContext);

  return (
    <th
      data-slot="table-head"
      className={cn(
        'meta-label h-10 px-3 text-left align-middle text-muted-foreground whitespace-nowrap',
        corte,
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }) {
  const corte = use(CorteContext);

  return (
    <td
      data-slot="table-cell"
      className={cn('px-3 py-2.5 align-middle whitespace-nowrap', corte, className)}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('mt-4 text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableColumnsHeader,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
};
