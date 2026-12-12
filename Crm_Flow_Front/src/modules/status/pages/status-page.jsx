/**
 * @file Página pública de status (`/status`, M4): estado geral, componentes (com aviso de medição
 * atrasada), incidentes e manutenções em aberto, histórico de 90 dias e inscrição por e-mail.
 */
import { CircleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  estadoDoComponente,
  formatarMomento,
  incidenteEncerrado,
  ROTULO_GERAL,
} from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';

import { CartaoDeIncidente } from '../components/cartao-de-incidente';
import { HistoricoDoComponente } from '../components/historico-do-componente';
import { InscricaoStatus } from '../components/inscricao-status';
import { LayoutDoStatus } from '../components/layout-do-status';
import { useHistoricoDoStatus, useStatusAtual } from '../hooks/use-status';

const LIMITE_RECENTES = 10;

function Secao({ titulo, children }) {
  return (
    <section className="grid gap-3">
      <h2 className="text-sm font-semibold text-foreground">{titulo}</h2>
      {children}
    </section>
  );
}

function FaixaGeral({ geral, atualizadoEm }) {
  const estado = estadoDoComponente(geral);

  return (
    <div
      className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-xl border border-border bg-card py-4 pr-5 pl-7"
      role="status"
    >
      <span aria-hidden="true" className={cn('absolute inset-y-0 left-0 w-2', estado.cor)} />
      <p className="flex items-center gap-2.5 text-lg font-semibold">
        <span aria-hidden="true" className={cn('size-3 rounded-full', estado.cor)} />
        {ROTULO_GERAL[geral] ?? estado.rotulo}
      </p>
      {atualizadoEm && (
        <p className="text-xs text-muted-foreground">
          Atualizado em {formatarMomento(atualizadoEm)}
        </p>
      )}
    </div>
  );
}

function ListaDeComponentes({ componentes }) {
  return (
    <ul className="grid overflow-hidden rounded-xl border border-border bg-card">
      {componentes.map((componente) => {
        const estado = estadoDoComponente(componente.estado);

        return (
          <li
            className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 last:border-b-0"
            key={componente.chave}
          >
            <span className="text-sm font-medium">{componente.nome}</span>
            <span className="grid justify-items-end gap-0.5">
              <span className={cn('flex items-center gap-1.5 text-sm', estado.texto)}>
                <span aria-hidden="true" className={cn('size-2.5 rounded-full', estado.cor)} />
                {estado.rotulo}
              </span>
              {componente.medicaoAtrasada && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CircleAlert aria-hidden="true" className="size-3.5 text-warning" />
                  Medição atrasada desde {formatarMomento(componente.checadoEm)}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default function StatusPage() {
  const atual = useStatusAtual();
  const historico = useHistoricoDoStatus();
  const dados = atual.data;
  const abertos = [...(dados?.incidentes ?? []), ...(dados?.manutencoes ?? [])].filter(
    (item) => !incidenteEncerrado(item),
  );
  const recentes = (historico.data?.incidentes ?? [])
    .filter((item) => incidenteEncerrado(item))
    .slice(0, LIMITE_RECENTES);

  return (
    <LayoutDoStatus>
      {atual.isPending ? (
        <div aria-busy="true" className="grid gap-4">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : atual.isError && !dados ? (
        <div className="grid gap-3">
          <ApiErrorAlert error={atual.error} title="Não foi possível carregar o status" />
          <div>
            <Button onClick={() => atual.refetch()} type="button" variant="outline">
              Tentar de novo
            </Button>
          </div>
        </div>
      ) : (
        <>
          <FaixaGeral atualizadoEm={dados.atualizadoEm} geral={dados.geral} />

          {abertos.length > 0 && (
            <Secao titulo="Em andamento e programado">
              <div className="grid gap-3">
                {abertos.map((item) => (
                  <CartaoDeIncidente incidente={item} key={item.id} />
                ))}
              </div>
            </Secao>
          )}

          <Secao titulo="Componentes">
            <ListaDeComponentes componentes={dados.componentes ?? []} />
          </Secao>
        </>
      )}

      <Secao titulo="Últimos 90 dias">
        {historico.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : historico.isError ? (
          <p className="text-sm text-muted-foreground">O histórico não pôde ser carregado agora.</p>
        ) : (
          <div className="grid gap-5 rounded-xl border border-border bg-card p-4">
            {(historico.data?.componentes ?? []).map((componente) => (
              <HistoricoDoComponente componente={componente} key={componente.chave} />
            ))}
          </div>
        )}
      </Secao>

      {recentes.length > 0 && (
        <Secao titulo="Incidentes recentes">
          <ul className="grid gap-2">
            {recentes.map((item) => (
              <li key={item.id}>
                <Link
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                  to={`/status/incidentes/${encodeURIComponent(item.id)}`}
                >
                  <span className="font-medium">{item.titulo}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatarMomento(item.resolvidoEm ?? item.criadoEm)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Secao>
      )}

      <InscricaoStatus />
    </LayoutDoStatus>
  );
}
