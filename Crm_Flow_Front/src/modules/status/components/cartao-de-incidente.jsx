/**
 * @file Cartão de incidente ou manutenção na página de status: título, estado, impacto,
 * componentes afetados, janela prevista e a linha do tempo.
 */
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import {
  COMPONENTES,
  estadoDoComponente,
  formatarMomento,
  incidenteEncerrado,
  rotuloDoEstadoDoIncidente,
  TIPOS_INCIDENTE,
} from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';

import { LinhaDoTempo } from './linha-do-tempo';

export function CartaoDeIncidente({ incidente, comLinhaDoTempo = true }) {
  const impacto = estadoDoComponente(incidente.impacto);
  const encerrado = incidenteEncerrado(incidente);
  const manutencao = incidente.tipo === 'manutencao';

  return (
    <article className="grid gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-1">
          <h3 className="text-sm font-semibold">
            <Link
              className="underline-offset-4 outline-none hover:underline focus-visible:underline"
              to={`/status/incidentes/${encodeURIComponent(incidente.id)}`}
            >
              {incidente.titulo}
            </Link>
          </h3>
          <p className="text-xs text-muted-foreground">
            {TIPOS_INCIDENTE[incidente.tipo] ?? 'Incidente'}
            {incidente.componentes?.length > 0 &&
              ` · ${incidente.componentes.map((chave) => COMPONENTES[chave] ?? chave).join(', ')}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!encerrado && (
            <span className="flex items-center gap-1.5 text-xs">
              <span aria-hidden="true" className={cn('size-2 rounded-full', impacto.cor)} />
              {impacto.rotulo}
            </span>
          )}
          <Badge variant={encerrado ? 'outline' : 'warning'}>
            {rotuloDoEstadoDoIncidente(incidente.estado)}
          </Badge>
        </div>
      </header>

      {manutencao && (incidente.inicioPrevisto || incidente.fimPrevisto) && (
        <p className="text-xs text-muted-foreground">
          Previsto de {formatarMomento(incidente.inicioPrevisto)} a{' '}
          {formatarMomento(incidente.fimPrevisto)}
        </p>
      )}
      {encerrado && incidente.resolvidoEm && (
        <p className="text-xs text-muted-foreground">
          {manutencao ? 'Concluída' : 'Resolvido'} em {formatarMomento(incidente.resolvidoEm)}
        </p>
      )}

      {comLinhaDoTempo && <LinhaDoTempo atualizacoes={incidente.atualizacoes} />}
    </article>
  );
}
