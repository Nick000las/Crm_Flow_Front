/**
 * @file Esqueletos das seções de Configurações do atendimento, com a forma do cartão que chega:
 * os mesmos blocos, na mesma ordem e com alturas próximas, no computador e no celular.
 */
import { Linha } from '@/components/loading-skeletons-telas';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const vezes = (quantidade, criar) => Array.from({ length: quantidade }, (_, i) => criar(i));

function Regiao({ label, className = 'grid gap-3', children }) {
  return (
    <div aria-busy="true" className={className} role="status">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function Cartao({ className, children }) {
  return (
    <Card className={cn('grid gap-5 p-5', className)} layout="plain">
      {children}
    </Card>
  );
}

/** Rótulo, caixa e a linha de ajuda. */
function Campo({ caixa = 'h-11 sm:h-9', className }) {
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Linha altura="h-5" className="w-32" />
      <Skeleton className={cn('w-full rounded-lg', caixa)} />
      <Linha altura="h-4" className="h-3 w-56 max-w-full" />
    </div>
  );
}

/** Texto à esquerda e a chave à direita. */
function Chave({ linhas = 'h-5' }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid min-w-0 flex-1 gap-1">
        <Linha altura="h-5" className="w-48 max-w-full" />
        <Linha altura={linhas} className="w-4/5" />
      </div>
      <Skeleton className="h-5 w-9 shrink-0 rounded-full" />
    </div>
  );
}

/** Título do bloco e a descrição, que quebra em duas linhas no celular. */
function Titulo({ descricao = false }) {
  return (
    <div className="grid gap-1">
      <Linha altura="h-5" className="w-40" />
      {descricao && <Linha altura="h-10 sm:h-5" className="w-full max-w-xl" />}
    </div>
  );
}

export function HorarioEsqueleto({ label }) {
  return (
    <Regiao className="grid gap-8" label={label}>
      <Linha altura="h-5" className="w-80 max-w-full" />
      <div className="grid gap-3">
        <Titulo descricao />
        <Skeleton className="h-30 rounded-xl sm:h-17" />
        <Card className="divide-y divide-border" layout="plain">
          {vezes(7, (i) => (
            <div
              className="flex h-26 flex-col justify-center gap-4 px-5 sm:h-15 sm:flex-row sm:items-center sm:justify-between"
              key={i}
            >
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-36 sm:mr-auto sm:ml-8" />
              <Skeleton className="hidden h-8 w-36 sm:block" />
            </div>
          ))}
        </Card>
      </div>
      <div className="grid gap-3">
        <Titulo descricao />
        <Skeleton className="h-27 rounded-xl sm:h-17" />
      </div>
    </Regiao>
  );
}

export function PersonaEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Card className="grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" layout="plain">
        <div className="grid gap-4 p-5">
          <Campo />
          {vezes(3, (i) => (
            <Skeleton className="h-20 rounded-lg" key={i} />
          ))}
        </div>
        <div className="grid content-start gap-3 border-t border-border p-5 sm:border-t-0 sm:border-l">
          <Linha altura="h-4" className="h-3 w-16" />
          <Skeleton className="h-18 rounded-lg" />
        </div>
      </Card>
    </Regiao>
  );
}

export function ComportamentoEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Cartao>
        {vezes(3, (i) => (
          <Chave key={i} linhas="h-15 sm:h-5" />
        ))}
      </Cartao>
    </Regiao>
  );
}

/** @param {{ campos?: number, horas?: boolean, label: string }} props */
export function MensagensEsqueleto({ campos = 1, horas = false, label }) {
  return (
    <Regiao label={label}>
      <Cartao>
        {vezes(campos, (i) => (
          <Campo caixa="h-28" key={i} />
        ))}
        {horas && <Campo className="max-w-40" />}
      </Cartao>
    </Regiao>
  );
}

export function EsperaEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Cartao>
        <Campo className="max-w-40" />
      </Cartao>
    </Regiao>
  );
}

export function InstrucoesEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Titulo descricao />
      <Cartao className="gap-4">
        <Campo caixa="h-56" />
        <Skeleton className="h-59 rounded-lg sm:h-25" />
      </Cartao>
    </Regiao>
  );
}

export function PromessasEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Cartao className="gap-4">
        <Campo />
        <div className="grid gap-2">
          <Linha altura="h-4" className="h-3 w-20" />
          <Linha altura="h-10 sm:h-5" className="w-4/5" />
        </div>
      </Cartao>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-25 rounded-xl sm:h-30" />
        <Skeleton className="h-30 rounded-xl" />
      </div>
    </Regiao>
  );
}

export function CidadesEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Cartao className="gap-3">
        <Chave linhas="h-10 sm:h-5" />
        <Linha altura="h-4" className="h-3 w-32" />
      </Cartao>
    </Regiao>
  );
}

export function AssinaturaEsqueleto({ label }) {
  return (
    <Regiao className="grid gap-6" label={label}>
      <Linha altura="h-15 sm:h-5" className="w-full max-w-2xl" />
      <div className="grid gap-3">
        <Titulo />
        <Cartao>
          <Chave linhas="h-10 sm:h-5" />
        </Cartao>
      </div>
      <div className="grid gap-3">
        <Titulo />
        <Cartao className="gap-3">
          <Campo />
          <Skeleton className="h-27 rounded-lg sm:h-23" />
        </Cartao>
      </div>
    </Regiao>
  );
}

export function ResumoDaPesquisaEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Cartao className="gap-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {vezes(3, (i) => (
            <Skeleton className="h-18 rounded-lg sm:h-23" key={i} />
          ))}
        </div>
        <Linha altura="h-5" className="w-48" />
      </Cartao>
    </Regiao>
  );
}

export function PesquisaEsqueleto({ label }) {
  return (
    <Regiao className="grid gap-6" label={label}>
      <Linha altura="h-15 sm:h-5" className="w-full" />
      <Cartao className="gap-4">
        <Chave />
        <Campo caixa="h-24" />
        <div className="grid gap-1">
          {vezes(3, (i) => (
            <Linha altura="h-10 sm:h-6" className="w-3/4" key={i} />
          ))}
        </div>
      </Cartao>
    </Regiao>
  );
}

export function ArquivosEsqueleto({ label }) {
  return (
    <Regiao label={label}>
      <Cartao className="gap-4">
        <div className="grid gap-1">
          <Linha altura="h-5" className="w-44" />
          <Linha altura="h-10 sm:h-5" className="w-full max-w-lg" />
        </div>
        <Skeleton className="h-44 rounded-lg" />
        <Skeleton className="h-48 rounded-lg" />
      </Cartao>
    </Regiao>
  );
}
