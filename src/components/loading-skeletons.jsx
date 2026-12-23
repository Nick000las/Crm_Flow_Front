/**
 * @file Kit de skeletons espelhados no layout real e wrapper `AsyncContent` com crossfade suave
 * entre carregamento e dados reais (com anti-flash e suporte a `reducedMotion`).
 */
import { useContext, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import { EntradaDaAbaContext } from '@/components/motion/entrada-da-aba';
import { TRANSITION_FAST } from '@/components/motion/motion-tokens';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { useDelayedLoading } from '@/hooks/use-delayed-loading';
import { classesDaColuna } from '@/lib/colunas-da-tabela';
import { cn } from '@/lib/utils';

const CARD_COUNTS = [3, 2, 3, 1];
const COL_WIDTHS = ['w-2/5', 'w-1/4', 'w-1/5', 'w-1/6', 'w-16'];

/**
 * Envolve áreas assíncronas: o skeleton aparece junto com o clique e os dados entram com um fade
 * curto. `delayMs` só para recargas pequenas dentro de uma tela já aberta, onde o skeleton
 * piscaria. Numa aba com os dados já prontos, quem anima é ela: aqui seria a segunda entrada.
 */
export function AsyncContent({ loading, skeleton, children, className, delayMs = 0 }) {
  const showSkeleton = useDelayedLoading(loading, delayMs);
  const reduceMotion = useReducedMotion();
  const abaAnima = useContext(EntradaDaAbaContext);
  const [esperou, setEsperou] = useState(loading);

  if (loading && !esperou) {
    setEsperou(true);
  }

  if (loading) {
    return showSkeleton ? (
      <div className={className}>{skeleton}</div>
    ) : (
      <div className={cn('min-h-40', className)} aria-busy="true" />
    );
  }

  return (
    <motion.div
      initial={reduceMotion || (abaAnima && !esperou) ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduceMotion ? { duration: 0 } : TRANSITION_FAST}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Skeleton de quadro Kanban / Pipeline comercial (colunas com cabeçalho, cards e ação inferior). */
export function BoardSkeleton({ columns = 4, label = 'Carregando quadro…' }) {
  return (
    <div
      className="flex min-h-[26rem] items-stretch gap-4 overflow-x-auto pb-4"
      aria-busy="true"
      role="status"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: columns }, (_, colIndex) => {
        const cards = CARD_COUNTS[colIndex % CARD_COUNTS.length];

        return (
          <div
            key={colIndex}
            className="flex w-[min(20rem,calc(100vw-3rem))] shrink-0 flex-col rounded-xl border border-border bg-surface p-3.5"
          >
            <div className="mb-3 flex items-center justify-between border-b border-border/60 pb-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-5 w-7 rounded-full" />
            </div>
            <div className="flex flex-1 flex-col gap-2.5 pb-3">
              {Array.from({ length: cards }, (_, cardIndex) => (
                <div
                  key={cardIndex}
                  className="space-y-2.5 rounded-xl border border-border bg-card p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-3 w-14" />
                    <Skeleton className="h-4 w-16 rounded-md" />
                  </div>
                  <Skeleton className="h-4 w-4/5" />
                  {cardIndex % 2 === 0 && <Skeleton className="h-3 w-3/5" />}
                  <div className="flex items-center justify-between border-t border-border/60 pt-2.5">
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-5 rounded-full" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="h-4 w-8" />
                  </div>
                </div>
              ))}
            </div>
            <Skeleton className="mt-auto h-8 w-full rounded-lg" />
          </div>
        );
      })}
    </div>
  );
}

/** Os cartões que as tabelas viram no celular (nome, menu e uma linha de resumo). */
export function CartoesSkeleton({ rows = 6, juntos = false, altura, className }) {
  return (
    <div
      data-slot="cartoes-em-espera"
      className={cn(
        'grid',
        juntos ? 'divide-y divide-border rounded-xl border border-border bg-card' : 'gap-2',
        className,
      )}
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className={cn(
            'grid content-start gap-2 p-3',
            !juntos && 'rounded-xl border border-border bg-card',
            altura,
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <Skeleton className={cn('h-5', index % 2 ? 'w-2/5' : 'w-1/2')} />
            <Skeleton className="size-5" />
          </div>
          <Skeleton className="h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}

const SO_CARTOES = { sm: 'sm:hidden', md: 'md:hidden', lg: 'lg:hidden', conteiner: '@3xl:hidden' };
const SO_TABELA = {
  sm: 'hidden sm:block',
  md: 'hidden md:block',
  lg: 'hidden lg:block',
  conteiner: 'hidden @3xl:block',
};

/** Larguras das barras: mudam de linha para linha, mas sempre dentro da coluna. */
const BARRAS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-3/5'];
const FORMAS = {
  caixa: 'size-4 rounded-sm',
  botao: 'size-6',
  selo: 'h-5 w-20 max-w-full rounded-full',
  campo: 'h-9 w-full rounded-lg',
};
const JUSTIFICAR = { direita: 'justify-end', centro: 'justify-center' };

function CelulaEmEspera({ coluna, indice }) {
  const barra = BARRAS[indice % BARRAS.length];

  return (
    <TableCell className={cn(classesDaColuna(coluna), 'py-0')}>
      <div className={cn('flex items-center', JUSTIFICAR[coluna.alinhar])}>
        {coluna.espera === 'duas' ? (
          <div className="w-full space-y-1.5">
            <Skeleton className={cn('h-3.5', barra)} />
            <Skeleton className="h-3 w-2/5" />
          </div>
        ) : (
          <Skeleton className={FORMAS[coluna.espera] ?? cn('h-3.5', barra)} />
        )}
      </div>
    </TableCell>
  );
}

const MOLDURA = 'theme-data-table overflow-x-auto rounded-xl border border-border bg-card';
const SEM_MOLDURA = 'rounded-none border-0';

/**
 * Lista de itens que não é tabela: texto à esquerda e os controles à direita, com as mesmas classes
 * de linha da lista pronta (`linha`), para nada mudar de lugar.
 *
 * @param {{
 *   label: string,
 *   linhas?: number,
 *   textos?: string[],
 *   controles?: string[],
 *   separadas?: boolean,
 *   linha?: string,
 * }} props `textos` e `controles`: classes de tamanho de cada barra; `separadas`: um cartão por item
 */
export function LinhasSkeleton({
  label,
  linhas = 4,
  textos = ['h-3.5 w-2/5', 'h-3 w-3/5'],
  controles = [],
  separadas = false,
  linha,
}) {
  return (
    <div
      aria-busy="true"
      className={cn('grid', separadas ? 'gap-2' : 'divide-y divide-border')}
      role="status"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: linhas }, (_, indice) => (
        <div
          className={cn(
            'flex flex-wrap items-center gap-x-4 gap-y-2',
            separadas && 'rounded-xl border border-border bg-card px-3 py-2.5',
            linha,
          )}
          key={indice}
        >
          <div className="grid min-w-0 flex-1 basis-40 gap-2">
            {textos.map((tamanho) => (
              <Skeleton className={cn('max-w-full', tamanho)} key={tamanho} />
            ))}
          </div>
          {controles.map((tamanho, posicao) => (
            <Skeleton className={cn('rounded-lg', tamanho)} key={posicao} />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton de tabela, com a mesma `<table>` e o mesmo `modelo` da tabela pronta: títulos, colunas e
 * linhas já nascem no lugar. `titulo` é o do `TableColumnsHeader`. Sem `modelo` (uma lista que não é
 * tabela), desenha linhas genéricas.
 *
 * @param {{
 *   modelo?: import('@/lib/colunas-da-tabela').ModeloDaTabela,
 *   rows?: number,
 *   columns?: number,
 *   label?: string,
 *   paginacao?: boolean,
 *   semMoldura?: boolean,
 *   titulo?: (coluna: import('@/lib/colunas-da-tabela').ColunaDaTabela) => import('react').ReactNode,
 * }} props `paginacao` guarda o lugar da barra embaixo da tabela; `semMoldura`, dentro de um cartão
 */
export function TableSkeleton({
  modelo,
  rows = 6,
  columns = 5,
  label = 'Carregando registros…',
  paginacao = false,
  semMoldura = false,
  titulo,
}) {
  const cartoes = modelo ? modelo.cartoes : { ate: 'sm' };

  return (
    <div
      aria-busy="true"
      className={cartoes?.ate === 'conteiner' ? '@container' : undefined}
      role="status"
    >
      <span className="sr-only">{label}</span>
      {cartoes?.barra && (
        <Skeleton className={cn('mb-2 rounded-lg', cartoes.barra, SO_CARTOES[cartoes.ate])} />
      )}
      {cartoes && (
        <CartoesSkeleton
          altura={cartoes.altura}
          className={cn(SO_CARTOES[cartoes.ate], cartoes.classe, semMoldura && SEM_MOLDURA)}
          juntos={cartoes.juntos}
          rows={rows}
        />
      )}
      {modelo ? (
        <div className={cn(MOLDURA, SO_TABELA[cartoes?.ate], semMoldura && SEM_MOLDURA)}>
          <Table modelo={modelo}>
            <TableColumnsHeader modelo={modelo} titulo={titulo} />
            <TableBody>
              {Array.from({ length: rows }, (_, linha) => (
                <TableRow key={linha}>
                  {modelo.colunas.map((coluna, posicao) => (
                    <CelulaEmEspera coluna={coluna} indice={linha + posicao} key={coluna.id} />
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <LinhasDeTabela columns={columns} rows={rows} />
      )}
      {paginacao && (
        <div className="mt-4 flex items-center justify-between">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      )}
    </div>
  );
}

/**
 * Tabela sem linhas: os títulos ficam onde estavam e o aviso (`children`, um `EmptyState`) entra
 * embaixo. Nos cartões, só o aviso.
 *
 * @param {{
 *   modelo: import('@/lib/colunas-da-tabela').ModeloDaTabela,
 *   children: import('react').ReactNode,
 * }} props
 */
export function TabelaVazia({ modelo, children }) {
  const ate = modelo.cartoes?.ate;

  return (
    <div className={ate === 'conteiner' ? '@container' : undefined}>
      <div
        className={cn(
          MOLDURA,
          '[&>.theme-empty-state]:rounded-none [&>.theme-empty-state]:border-0',
        )}
      >
        <div className={cn('border-b border-border', SO_TABELA[ate])}>
          <Table caber modelo={modelo}>
            <TableColumnsHeader className="[&_tr]:border-0" modelo={modelo} />
          </Table>
        </div>
        {children}
      </div>
    </div>
  );
}

function LinhasDeTabela({ rows, columns }) {
  return (
    <div className="hidden overflow-hidden rounded-xl border border-border bg-card sm:block">
      <div className="flex items-center gap-4 border-b border-border bg-surface/70 px-4 py-3">
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton key={index} className={cn('h-3', COL_WIDTHS[index % COL_WIDTHS.length])} />
        ))}
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }, (_, rowIndex) => (
          <div key={rowIndex} className="flex items-center gap-4 px-4 py-3.5">
            {Array.from({ length: columns }, (_, colIndex) => (
              <Skeleton
                key={colIndex}
                className={cn('h-3.5', COL_WIDTHS[(colIndex + (rowIndex % 2)) % COL_WIDTHS.length])}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton de grade de cards (Galeria de quadros, Gerenciar quadros, Dashboard). */
export function CardGridSkeleton({
  cards = 6,
  columnsClass = 'sm:grid-cols-2 lg:grid-cols-3',
  label = 'Carregando itens…',
}) {
  return (
    <div className={cn('grid gap-4', columnsClass)} aria-busy="true" role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: cards }, (_, index) => (
        <div
          key={index}
          className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="size-9 rounded-lg" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-4/5" />
          </div>
          <div className="flex items-center justify-between border-t border-border/60 pt-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton de formulário / seção de configurações ou detalhe. */
export function FormSkeleton({ fields = 4, label = 'Carregando dados…' }) {
  return (
    <div
      className="space-y-5 rounded-xl border border-border bg-card p-6"
      aria-busy="true"
      role="status"
    >
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
    </div>
  );
}

/** Skeleton de métricas (KPIs + tabela, usado em Forecast e Relatório do Kanban). */
export function MetricsSkeleton({ stats = 4, rows = 4, modelo, label = 'Calculando métricas…' }) {
  return (
    <div className="space-y-5" aria-busy="true" role="status">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: stats }, (_, index) => (
          <div key={index} className="space-y-2 rounded-xl border border-border bg-card p-4">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-7 w-20" />
          </div>
        ))}
      </div>
      <TableSkeleton columns={4} label={label} modelo={modelo} rows={rows} />
    </div>
  );
}
