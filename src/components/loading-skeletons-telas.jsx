/**
 * @file Peças e esqueletos com a forma de cada tela: cabeçalho, abas, barra de filtros e o corpo.
 * Usados no esqueleto do clique (`lib/telas.jsx`) e pelas próprias telas enquanto os dados chegam.
 */
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useDestino } from '@/hooks/use-destino';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { CRM_FEATURES } from '@/modules/crm/constants';
import { useModeloDosLeads } from '@/modules/crm/hooks/use-modelo-dos-leads';
import { useModeloDosNegocios } from '@/modules/crm/hooks/use-modelo-dos-negocios';
import { lerFechados, lerVisao, VISOES } from '@/modules/crm/lib/negocios-url';

import { BoardSkeleton, CardGridSkeleton, TableSkeleton } from './loading-skeletons';

const vezes = (quantidade, criar) => Array.from({ length: quantidade }, (_, i) => criar(i));

/** Anuncia o carregamento uma vez só; as peças de dentro são decorativas. */
function Regiao({ label, className, children }) {
  return (
    <div className={className} aria-busy="true" role="status">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Uma linha de texto: ocupa a altura da linha e desenha a barra um pouco menor. */
export function Linha({ altura, className }) {
  return (
    <div className={cn('flex min-w-0 items-center', altura)}>
      <Skeleton className={cn('h-3.5', className)} />
    </div>
  );
}

/** Mesmas alturas e margens do `PageHeader`, para o conteúdo não descer nem subir. */
export function CabecalhoSkeleton({
  sobretitulo = false,
  descricao = false,
  acoes = 0,
  className,
}) {
  return (
    <div
      className={cn(
        'mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {sobretitulo && (
          <div className="mb-1 flex h-4 items-center">
            <Skeleton className="h-3 w-16" />
          </div>
        )}
        <div className="flex h-7 items-center sm:h-8">
          <Skeleton className="h-6 w-48 max-w-full" />
        </div>
        {descricao && (
          <div className="mt-1 flex h-[1.4rem] items-center">
            <Skeleton className="h-3.5 w-full max-w-xl" />
          </div>
        )}
      </div>
      {acoes > 0 && (
        <div className="flex shrink-0 gap-2">
          {vezes(acoes, (i) => (
            <Skeleton key={i} className="h-9 w-28 rounded-lg" />
          ))}
        </div>
      )}
    </div>
  );
}

export function AbasSkeleton({ abas = 2, className }) {
  return (
    <div className={cn('mb-4 flex flex-wrap gap-x-4 gap-y-1 border-b border-border', className)}>
      {vezes(abas, (i) => (
        <div key={i} className="flex h-9 items-center">
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

/** Busca e filtros: no celular a busca ocupa a linha inteira. */
export function BarraSkeleton({ filtros = 3, linhasNoCelular = 0, className }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <Skeleton className="h-9 w-full rounded-lg sm:w-72" />
      {vezes(filtros, (i) => (
        <Skeleton key={i} className="h-9 w-24 rounded-lg" />
      ))}
      {/* No celular a barra real quebra em mais linhas. */}
      {vezes(linhasNoCelular, (i) => (
        <Skeleton key={i} className="h-9 w-full rounded-lg sm:hidden" />
      ))}
    </div>
  );
}

/** Lista de linhas com ações (cadastros, formulários, lista de espera). */
export function ListaSkeleton({ linhas = 3, label = 'Carregando itens…' }) {
  return (
    <Regiao className="grid gap-2" label={label}>
      {vezes(linhas, (i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <Skeleton className={cn('h-4', i % 2 ? 'w-32' : 'w-44')} />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-16 rounded-md" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </Regiao>
  );
}

/** A agenda do dia: grade de horários no computador, um cartão por pessoa no celular. */
export function AgendaSkeleton({ label = 'Carregando a agenda…' }) {
  return (
    <Regiao label={label}>
      <div className="grid gap-3 sm:hidden">
        <Skeleton className="h-14 rounded-xl" />
        {vezes(2, (i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-border bg-card p-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-9 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="hidden gap-3 sm:grid">
        <Skeleton className="h-10 rounded-xl" />
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid grid-cols-[3.5rem_1fr_1fr] border-b border-border">
            <span />
            {vezes(2, (i) => (
              <div key={i} className="grid h-12 place-content-center">
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
          {vezes(10, (i) => (
            <div key={i} className="flex h-12 items-start border-b border-border/60 px-2 pt-1.5">
              <Skeleton className="h-3 w-9" />
            </div>
          ))}
        </div>
      </div>
    </Regiao>
  );
}

/** A caixa de entrada: a lista de conversas e, no computador, a conversa ao lado. */
export function ConversasSkeleton({ label = 'Carregando conversas…' }) {
  return (
    <Regiao
      className="grid h-[calc(100dvh-12rem)] min-h-[26rem] overflow-hidden rounded-xl border border-border md:h-[calc(100dvh-7rem)] md:grid-cols-[minmax(16rem,20rem)_1fr]"
      label={label}
    >
      <div className="min-w-0 overflow-hidden border-border md:border-r">
        <div className="grid gap-2 border-b border-border p-3">
          <Skeleton className="h-9 rounded-lg" />
          <div className="flex flex-wrap gap-2">
            {vezes(4, (i) => (
              <Skeleton key={i} className="h-8 w-24 rounded-full" />
            ))}
          </div>
        </div>
        {vezes(6, (i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-2.5">
            <Skeleton className="size-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-3 w-5/6" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden place-content-center justify-items-center gap-3 md:grid">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-4 w-44" />
      </div>
    </Regiao>
  );
}

/** Configurações: os grupos ao lado (um seletor em telas menores) e a seção. */
export function ConfiguracoesSkeleton({ abas = 4, label = 'Carregando configurações…' }) {
  return (
    <Regiao className="flex min-w-0 flex-col gap-6 xl:flex-row xl:items-start" label={label}>
      <Skeleton className="h-10 rounded-lg xl:hidden" />
      <div className="hidden w-60 shrink-0 gap-1.5 xl:grid">
        {vezes(5, (i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <AbasSkeleton abas={abas} className="mb-5" />
        <div className="space-y-3">
          {vezes(4, (i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      </div>
    </Regiao>
  );
}

/** A ficha do lead: ações, abas e os dados em linhas de rótulo e valor. */
export function FichaSkeleton({ label = 'Carregando lead…' }) {
  return (
    <Regiao label={label}>
      <div className="flex gap-2 px-6 pt-3">
        <Skeleton className="h-9 w-20 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <AbasSkeleton abas={5} className="mt-3 px-6" />
      <div className="space-y-2 px-6">
        <Skeleton className="h-3 w-16" />
        <div className="divide-y divide-border/60 rounded-xl border border-border px-3">
          {vezes(4, (i) => (
            <div key={i} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:gap-10">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 w-40" />
            </div>
          ))}
        </div>
      </div>
    </Regiao>
  );
}

/** A previsão: o gráfico dos meses e os cartões do que ficou fora dele. */
export function PrevisaoSkeleton({ label = 'Carregando a previsão de vendas…' }) {
  return (
    <Regiao className="space-y-4" label={label}>
      <div className="grid gap-2 sm:grid-cols-3">
        {vezes(3, (i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-52 rounded-xl" />
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {vezes(5, (i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    </Regiao>
  );
}

/** Os números do atendimento: a faixa de totais e os dois quadros abaixo dela. */
export function NumerosSkeleton({ label = 'Carregando os números…' }) {
  return (
    <Regiao className="space-y-4" label={label}>
      <div className="grid divide-y divide-border rounded-xl border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {vezes(4, (i) => (
          <div key={i} className="space-y-2 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-10" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
      <Skeleton className="h-24 rounded-xl" />
      <Skeleton className="h-52 rounded-xl" />
    </Regiao>
  );
}

const SEM_COLUNAS = [];

/** A tabela de leads, com as larguras da última visita. */
export function LeadsSkeleton({ label = 'Carregando leads…' }) {
  const { user } = useAuth();
  const modelo = useModeloDosLeads({
    prontas: false,
    colunas: SEM_COLUNAS,
    identificador: null,
    comSelecao: temFeature(user, CRM_FEATURES.MASSA),
    lixeira: false,
  });

  return <TableSkeleton label={label} modelo={modelo} paginacao rows={8} />;
}

/** Com as colunas da última visita: aqui os campos da empresa ainda não chegaram. */
function ListaDeNegociosSkeleton({ fechados, label }) {
  const modelo = useModeloDosNegocios({ fechados });

  return <TableSkeleton label={label} modelo={modelo} paginacao rows={8} />;
}

/** Negócios inteiro, na visão do endereço (quadro ou lista), com os espaços da tela pronta. */
export function NegociosSkeleton({ label = 'Carregando negócios…' }) {
  const params = new URLSearchParams(useDestino().search);
  const lista = lerVisao(params) === VISOES.LISTA;

  return (
    <div
      className={cn('flex min-h-0 flex-1 flex-col gap-4', lista && 'mx-auto w-full max-w-tabela')}
    >
      <CabecalhoSkeleton
        acoes={2}
        className="mb-0 gap-3 sm:flex-col sm:items-start sm:gap-3 lg:flex-row lg:items-end lg:justify-between"
        sobretitulo
      />
      <BarraSkeleton className="*:h-8" linhasNoCelular={lista ? 0 : 1} />
      {lista ? (
        <ListaDeNegociosSkeleton fechados={lerFechados(params)} label={label} />
      ) : (
        <BoardSkeleton label={label} />
      )}
    </div>
  );
}

/** Minha conta: os cartões curtos de dados e segurança. */
export function ContaSkeleton({ label = 'Carregando dados da conta…' }) {
  return (
    <Regiao className="grid gap-6" label={label}>
      {/* Os dois cartões da conta, com as mesmas linhas, para "Aparência" não descer. */}
      <Card>
        <CardHeader>
          <Linha altura="h-5.5" className="w-24" />
        </CardHeader>
        <CardContent className="grid gap-x-6 gap-y-3 sm:grid-cols-[8rem_1fr]">
          {vezes(6, (i) => (
            <Linha key={i} altura="h-5" className={i % 2 ? 'w-40' : 'w-16'} />
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="gap-1">
          <Linha altura="h-5.5" className="w-52" />
          <Linha altura="h-5" className="w-64 max-w-full" />
        </CardHeader>
      </Card>
    </Regiao>
  );
}

/** A galeria de quadros: a linha da contagem e os cartões na mesma grade. */
export function GaleriaSkeleton({ label = 'Carregando quadros…' }) {
  return (
    <div className="space-y-4">
      <Skeleton className="h-4 w-16" />
      <CardGridSkeleton
        cards={4}
        columnsClass="grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]"
        label={label}
      />
    </div>
  );
}

function CampoSkeleton() {
  return (
    <div className="grid gap-2">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-11 rounded-lg" />
    </div>
  );
}

/** Páginas abertas por link (formulário e agendamento): título, opções, campos e o botão. */
export function PaginaPublicaSkeleton({ opcoes = 0, campos = 2, label = 'Carregando…' }) {
  return (
    <Regiao className="grid gap-6" label={label}>
      <div className="grid gap-1">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-7 w-56 max-w-full" />
      </div>
      {opcoes > 0 && (
        <div className="grid gap-2">
          <Skeleton className="h-6 w-24" />
          <div className="grid gap-2 sm:grid-cols-2">
            {vezes(opcoes, (i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
          <Skeleton className="mt-4 h-5 w-64 max-w-full" />
        </div>
      )}
      <div className="grid gap-4 border-t border-border pt-5">
        <Skeleton className="h-6 w-28" />
        {vezes(campos, (i) => (
          <CampoSkeleton key={i} />
        ))}
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-11 rounded-lg" />
      </div>
    </Regiao>
  );
}
